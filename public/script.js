let currPage = 1;
let pageLimit = 10;
let totalPages = 1;

const TOKEN_KEY = 'token';

const products = document.getElementById('products');
const statusEl = document.getElementById('status');
const pagination = document.getElementById('pagination');

const loginView = document.getElementById('login-view');
const loginForm = document.getElementById('login-form');

const loginInput = document.getElementById('login-input');
const passwordInput = document.getElementById('password-input');

const loginError = document.getElementById('login-error');

const userBox = document.getElementById('user-box');
const userName = document.getElementById('user-name');

const logoutBtn = document.getElementById('logout-btn');

const appView = document.getElementById('app-view');

const buttons = pagination.querySelectorAll('button');
let prev = buttons[0];
let next = buttons[1];
let pageInfoNum = pagination.querySelector('.page-info');

function formatPrice(value)
{
  return `${Number(value).toFixed(2)}$`;
}

function getToken()
{
  return localStorage.getItem(TOKEN_KEY);
}

function decodePayload(token)
{
  try 
  {
    const base64Url = token.split('.')[1];

    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');

    const payload = JSON.parse(atob(base64));

    return payload;
  }
  catch 
  { 
    return null;
  }
}

function getSession()
{
  const token = getToken();

  if (!token)
  {
    return null;
  }

  const payload = decodePayload(token);

  if (!payload || typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now())
  {
    localStorage.removeItem(TOKEN_KEY);
    return null;
  }

  return payload;
}

function logout()
{
  products.textContent = '';
  statusEl.textContent = '';
  currPage = 1;
  totalPages = 1;
  showLogin();

  localStorage.removeItem(TOKEN_KEY);
}

function showLogin()
{
  loginView.hidden = false;
  appView.hidden = true;
  userBox.hidden = true;

  userName.textContent = '';
}

function showApp(payload)
{
  loginView.hidden = true;
  appView.hidden = false;
  userBox.hidden = false;
  userName.textContent = payload.login;

  currPage = 1;
  totalPages = 1;
  load(currPage);
}

loginForm.addEventListener('submit', async (event) =>
{
  event.preventDefault();
  loginError.textContent = '';

  try
  {
    const response = await fetch('/auth',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: loginInput.value, password: passwordInput.value })
      });

    if (response.status === 401)
    {
      loginError.textContent = 'Wrong login or password.';
      return;
    }

    if (!response.ok)
    {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const { token } = await response.json();
    
    localStorage.setItem(TOKEN_KEY, token);
    passwordInput.value = '';
    loginInput.value = '';

    showApp(getSession());
  }
  catch (error)
  {
    console.error('Login failed: ', error);
    loginError.textContent = 'Something is wrong. Try again.';
  }
});

logoutBtn.addEventListener('click', () => logout());

async function load(page)
{
  products.textContent = '';
  statusEl.className = 'status';
  statusEl.textContent = 'loading...';

  prev.disabled = true;
  next.disabled = true;

  try
  {
    const response = await fetch(`/api/products?page=${page}&limit=${pageLimit}`, 
                      {
                        headers: { Authorization: `Bearer ${getToken()}` }
                      });

    if (!response.ok)
    {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    if (response.status === 401)
    {
      logout('Session expired. Please log in again.');
      return;
    }

    const res = await response.json();
    
    const items = res.data;

    totalPages = res.pagination.totalPages;
    currPage = page;

    if (items.length === 0)
    {
      statusEl.textContent = 'No products found.';
      return;
    }

    statusEl.textContent = '';
    render(items);
  }
  catch (error)
  {
    console.error('Could not fetch products: ', error);
    statusEl.className = 'status error';
    statusEl.textContent = 'Failed to load products.';
  }
  finally
  {
    updatePagination();
  }
}

function render(items)
{
  products.textContent = '';

  items.forEach(product => 
  {
    const isFeatured = Number(product.is_featured) === 1;
    const isSoldOut = Number(product.stock_quantity) === 0;
    const hasSale = product.sale_price !== null && 
                    product.sale_price !== undefined && 
                    Number(product.sale_price) < Number(product.price);

    const article = document.createElement('article');

    let card = 'product';
    if (isFeatured)
    {
      card += ' featured';
    }

    if (isSoldOut)
    {
      card += ' out-of-stock';
    }

    article.className = card;

    const img = document.createElement('div');

    img.className = 'product-image';

    if (isFeatured)
    {
      const featuredTag = document.createElement('span');

      featuredTag.className = 'tag';
      featuredTag.textContent = 'Featured';
      img.appendChild(featuredTag);
    }

    if (hasSale)
    {
      const percent = Math.round(((product.price - product.sale_price) / product.price) * 100);

      const saleTag = document.createElement('span');
      saleTag.className = 'tag tag-sale';
      saleTag.textContent = `-${percent}%`;
      img.appendChild(saleTag);
    }

    if (isSoldOut)
    {
      const soldTag = document.createElement('span');
      soldTag.className = 'tag tag-muted';
      soldTag.textContent = 'Sold out';
      img.appendChild(soldTag);
    }

    article.appendChild(img);

    const body = document.createElement('div');
    body.className = 'product-body';

    const title = document.createElement('h2');
    title.className = 'product-title';
    title.textContent = product.name;

    body.appendChild(title);

    const descr = document.createElement('p');
    descr.className = 'product-desc';
    descr.textContent = product.description;

    body.appendChild(descr);

    const meta = document.createElement('p');
    meta.className = 'product-meta';
    const stockText = isSoldOut ? 'Out of stock' : `Available: ${product.stock_quantity}`;
    meta.textContent = `${product.rating_average} | ${stockText}`;

    body.appendChild(meta);

    const footer = document.createElement('div');
    footer.className = 'product-footer';

    const price = document.createElement('p');
    price.className = 'price';

    if (hasSale)
    {
      const oldPrice = document.createElement('span');
      oldPrice.className = 'old-price';
      oldPrice.textContent = formatPrice(product.price);

      const salePrice = document.createElement('span');
      salePrice.className = 'sale';
      salePrice.textContent = formatPrice(product.sale_price);

      price.appendChild(oldPrice);
      price.appendChild(salePrice);
    }
    else
    {
      price.textContent = formatPrice(product.price);
    }

    footer.appendChild(price);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-primary btn-sm';
    button.textContent = 'Add to cart';

    button.disabled = isSoldOut;

    footer.appendChild(button);

    body.appendChild(footer);

    article.appendChild(body);

    products.appendChild(article);
  });
}

function updatePagination()
{
  pageInfoNum.textContent = `Page ${currPage} of ${totalPages}`;

  if (currPage === 1)
  {
    prev.disabled = true;
  }
  else
  {
    prev.disabled = false;
  }

  if (currPage === totalPages)
  {
    next.disabled = true;
  }
  else
  {
    next.disabled = false;
  }
}

prev.addEventListener('click', () =>
  {
    if (currPage > 1)
    {
      load(currPage - 1)
    }
  });

next.addEventListener('click', () =>
  {
    if (currPage < totalPages)
    {
      load(currPage + 1)
    }
  });

const session = getSession();

if (session)
{
  showApp(session);
}
else
{
  showLogin();
}