let currPage = 1;
let pageLimit = 10;
let totalPages = 1;

const products = document.getElementById('products');
const statusEl = document.getElementById('status');
const pagination = document.getElementById('pagination');

const buttons = pagination.querySelectorAll('button');
let prev = buttons[0];
let next = buttons[1];
let pageInfoNum = pagination.querySelector('.page-info');

function formatPrice(value)
{
  return `${Number(value).toFixed(2)}$`;
}

async function load(page)
{
  products.textContent = '';
  statusEl.className = 'status';
  statusEl.textContent = 'loading...';

  prev.disabled = true;
  next.disabled = true;

  try
  {
    const response = await fetch(`https://http-api-1.zavhorodnii.org/api/products?page=${page}&limit=${pageLimit}`);

    if (!response.ok)
    {
      throw new Error(`HTTP error! Status: ${response.status}`);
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

load(currPage);