/**
 * Choco Dubai product catalog.
 * `crop` = normalized visible box inside the PNG (ignores transparent padding).
 */
const PRODUCT_CROP = {
  classic: { x: 0.005, y: 0.004, w: 0.990, h: 0.993 },
  g100:    { x: 0.034, y: 0.023, w: 0.930, h: 0.954 },
  dates:   { x: 0.237, y: 0.082, w: 0.552, h: 0.836 }
};

const PRODUCTS = [
  {
    id: 'choco-dubai-classic',
    name: 'Choco Dubai Classic',
    image: 'assets/products/choco-dubai-classic.png?v=2',
    aspect: 1.494,
    crop: PRODUCT_CROP.classic,
    thumbScale: 1
  },
  {
    id: 'assorted-100g',
    name: 'Assorted 100g',
    image: 'assets/products/assorted-100g.png?v=2',
    aspect: 1.562,
    crop: PRODUCT_CROP.g100,
    thumbScale: 1
  },
  {
    id: 'caramel-100g',
    name: 'Caramel 100g',
    image: 'assets/products/caramel-100g.png?v=2',
    aspect: 1.562,
    crop: PRODUCT_CROP.g100,
    thumbScale: 1
  },
  {
    id: 'coconut-100g',
    name: 'Coconut 100g',
    image: 'assets/products/coconut-100g.png?v=2',
    aspect: 1.562,
    crop: PRODUCT_CROP.g100,
    thumbScale: 1
  },
  {
    id: 'coffee-100g',
    name: 'Coffee 100g',
    image: 'assets/products/coffee-100g.png?v=2',
    aspect: 1.562,
    crop: PRODUCT_CROP.g100,
    thumbScale: 1
  },
  {
    id: 'dark-100g',
    name: 'Dark 100g',
    image: 'assets/products/dark-100g.png?v=2',
    aspect: 1.562,
    crop: PRODUCT_CROP.g100,
    thumbScale: 1
  },
  {
    id: 'mango-100g',
    name: 'Mango 100g',
    image: 'assets/products/mango-100g.png?v=2',
    aspect: 1.562,
    crop: PRODUCT_CROP.g100,
    thumbScale: 1
  },
  {
    id: 'pistachio-100g',
    name: 'Pistachio 100g',
    image: 'assets/products/pistachio-100g.png?v=2',
    aspect: 1.562,
    crop: PRODUCT_CROP.g100,
    thumbScale: 1
  },
  {
    id: 'ruby-100g',
    name: 'Ruby 100g',
    image: 'assets/products/ruby-100g.png?v=2',
    aspect: 1.562,
    crop: PRODUCT_CROP.g100,
    thumbScale: 1
  },
  {
    id: 'biscoff-dates',
    name: 'Biscoff Dates',
    image: 'assets/products/biscoff-dates.png?v=2',
    aspect: 1.514,
    crop: PRODUCT_CROP.dates,
    thumbScale: 1.68
  },
  {
    id: 'croissant-dates',
    name: 'Croissant Dates',
    image: 'assets/products/croissant-dates.png?v=2',
    aspect: 1.519,
    crop: PRODUCT_CROP.dates,
    thumbScale: 1.68
  },
  {
    id: 'matcha-dates',
    name: 'Matcha Dates',
    image: 'assets/products/matcha-dates.png?v=2',
    aspect: 1.511,
    crop: PRODUCT_CROP.dates,
    thumbScale: 1.68
  },
  {
    id: 'raffaello-dates',
    name: 'Raffaello Dates',
    image: 'assets/products/raffaello-dates.png?v=2',
    aspect: 1.515,
    crop: PRODUCT_CROP.dates,
    thumbScale: 1.68
  },
  {
    id: 'tiramisu-dates',
    name: 'Tiramisu Dates',
    image: 'assets/products/tiramisu-dates.png?v=2',
    aspect: 1.512,
    crop: PRODUCT_CROP.dates,
    thumbScale: 1.68
  }
];

const ProductStore = (() => {
  'use strict';

  let selected = null;

  function getAll() {
    return PRODUCTS;
  }

  function getById(id) {
    return PRODUCTS.find((p) => p.id === id) || null;
  }

  function getSelected() {
    return selected;
  }

  function getSelectedAspect() {
    return selected && selected.aspect ? selected.aspect : 1.52;
  }

  function getSelectedCrop() {
    return (selected && selected.crop) || PRODUCT_CROP.g100;
  }

  function getThumbScale(product) {
    const p = product || selected;
    return p && p.thumbScale ? p.thumbScale : 1;
  }

  function select(id) {
    selected = getById(id);
    return selected;
  }

  function clear() {
    selected = null;
  }

  return {
    getAll, getById, getSelected, getSelectedAspect, getSelectedCrop,
    getThumbScale, select, clear
  };
})();
