// Snapshot of owner catalogue, not live inventory.
export const SHOP_ORIGIN='https://www.lakesidepicnic.co.uk';
export type ShopProduct={id:string;name:string;image:string;url:string;price:string};
export type ShelfSection={id:string;name:string;products:ShopProduct[]};
export const SHELF_SECTIONS:ShelfSection[]=[
  {
    "id": "mint",
    "name": "Romney’s Kendal Mint Cake",
    "products": [
      {
        "id": "romney-s-kendal-mint-cake-85g-bar",
        "name": "White Kendal Mint Cake · 85 g",
        "image": "/product-images/google-menu/romney-s-kendal-mint-cake-85g-bar.webp",
        "url": "/products/romney-s-kendal-mint-cake-85g-bar/index.html",
        "price": "£1.50"
      },
      {
        "id": "brown-kendal-mint-cake-85g",
        "name": "Brown Kendal Mint Cake · 85 g",
        "image": "/optimized/Mintcake/mintcake_brown.webp",
        "url": "/products/brown-kendal-mint-cake-85g/index.html",
        "price": "£1.50"
      },
      {
        "id": "chocolate-covered-kendal-mint-cake-113g",
        "name": "Chocolate-covered Kendal Mint Cake · 113 g",
        "image": "/product-images/google-menu/chocolate-covered-kendal-mint-cake-113g.webp",
        "url": "/products/chocolate-covered-kendal-mint-cake-113g/index.html",
        "price": "£2.65"
      }
    ]
  },
  {
    "id": "treats",
    "name": "Local treats",
    "products": [
      {
        "id": "lakeland-rock",
        "name": "Lakeland Rock",
        "image": "/optimized/Mintcake/lakelandr.webp",
        "url": "/products/lakeland-rock/index.html",
        "price": "£1.50"
      },
      {
        "id": "dubai-chocolate",
        "name": "Dubai Chocolate",
        "image": "/optimized/Mintcake/dubai.webp",
        "url": "/products/dubai-chocolate/index.html",
        "price": "£2.60"
      },
      {
        "id": "giant-shortbread-cookies",
        "name": "Giant Shortbread Cookies",
        "image": "/optimized/Mintcake/buttershort.webp",
        "url": "/products/giant-shortbread-cookies/index.html",
        "price": "£4.50"
      },
      {
        "id": "giant-choc-chip-cookie-250g",
        "name": "Giant Choc Chip Cookie 250G",
        "image": "/optimized/Mintcake/Giant-Choc.webp",
        "url": "/products/giant-choc-chip-cookie-250g/index.html",
        "price": "£4.50"
      },
      {
        "id": "giant-ginger-lemon-cookie-250g",
        "name": "Giant Ginger & Lemon Cookie 250G",
        "image": "/optimized/Mintcake/Giant-ging.webp",
        "url": "/products/giant-ginger-lemon-cookie-250g/index.html",
        "price": "£4.50"
      },
      {
        "id": "ginger-biscuits-200g",
        "name": "Ginger Biscuits 200G",
        "image": "/optimized/Mintcake/gingerb.webp",
        "url": "/products/ginger-biscuits-200g/index.html",
        "price": "£3.00"
      },
      {
        "id": "golden-crunch-biscuits-200g",
        "name": "Golden Crunch Biscuits 200G",
        "image": "/optimized/Mintcake/goldenc.webp",
        "url": "/products/golden-crunch-biscuits-200g/index.html",
        "price": "£3.00"
      },
      {
        "id": "choc-chip-orange-biscuits-200g",
        "name": "Choc Chip & Orange Biscuits 200G",
        "image": "/optimized/Mintcake/Chocorangeb.webp",
        "url": "/products/choc-chip-orange-biscuits-200g/index.html",
        "price": "£3.00"
      },
      {
        "id": "chocolate-chip-biscuits-200g",
        "name": "Chocolate Chip Biscuits 200G",
        "image": "/optimized/Mintcake/Chocchip.webp",
        "url": "/products/chocolate-chip-biscuits-200g/index.html",
        "price": "£3.00"
      },
      {
        "id": "farmhouse-oaties-biscuits-200g",
        "name": "Farmhouse Oaties Biscuits 200G",
        "image": "/optimized/Mintcake/Farmh.webp",
        "url": "/products/farmhouse-oaties-biscuits-200g/index.html",
        "price": "£3.00"
      },
      {
        "id": "shortcake-biscuits-200g",
        "name": "Shortcake Biscuits 200G",
        "image": "/optimized/Mintcake/Shortcake.webp",
        "url": "/products/shortcake-biscuits-200g/index.html",
        "price": "£3.00"
      },
      {
        "id": "cherry-almond-biscuits-200g",
        "name": "Cherry & Almond Biscuits 200G",
        "image": "/optimized/Mintcake/Cherryb.webp",
        "url": "/products/cherry-almond-biscuits-200g/index.html",
        "price": "£3.00"
      },
      {
        "id": "after-dinner-mint-fudge-150g",
        "name": "After Dinner Mint Fudge 150G",
        "image": "/optimized/Mintcake/Afterdinner.webp",
        "url": "/products/after-dinner-mint-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "triple-choc-fudge-150g",
        "name": "Triple Choc Fudge 150G",
        "image": "/optimized/Mintcake/TripleF.webp",
        "url": "/products/triple-choc-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "honey-fudge-150g",
        "name": "Honey Fudge 150G",
        "image": "/optimized/Mintcake/Honey.webp",
        "url": "/products/honey-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "ginger-fudge-150g",
        "name": "Ginger Fudge 150G",
        "image": "/optimized/Mintcake/Ginger.webp",
        "url": "/products/ginger-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "butter-fudge-150g",
        "name": "Butter Fudge 150g",
        "image": "/optimized/Mintcake/Cbutter.webp",
        "url": "/products/butter-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "cointreau-orange-fudge-150g",
        "name": "Cointreau & Orange FUDGE 150G",
        "image": "/optimized/Mintcake/Con.webp",
        "url": "/products/cointreau-orange-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "chocolate-orange-fudge-150g",
        "name": "CHOCOLATE ORANGE FUDGE 150G",
        "image": "/optimized/Mintcake/choc-orange.webp",
        "url": "/products/chocolate-orange-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "chocolate-fudge-150g",
        "name": "CHOCOLATE FUDGE 150G",
        "image": "/optimized/Mintcake/Choc.webp",
        "url": "/products/chocolate-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "cappuccino-fudge-150g",
        "name": "CAPPUCCINO FUDGE 150G",
        "image": "/optimized/Mintcake/Cappuccino.webp",
        "url": "/products/cappuccino-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "banoffee-fudge-150g",
        "name": "BANOFFEE FUDGE 150G",
        "image": "/optimized/Mintcake/banof-fud.webp",
        "url": "/products/banoffee-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "rum-raisin-fudge-150g",
        "name": "RUM & RAISIN FUDGE 150G",
        "image": "/optimized/Mintcake/RumF.webp",
        "url": "/products/rum-raisin-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "white-choc-fudge-150g",
        "name": "WHITE CHOC FUDGE 150G",
        "image": "/optimized/Mintcake/Belg.webp",
        "url": "/products/white-choc-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "salted-caramel-fudge-150g",
        "name": "SALTED CARAMEL FUDGE 150G",
        "image": "/optimized/Mintcake/Salted.webp",
        "url": "/products/salted-caramel-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "vanilla-fudge-150g",
        "name": "VANILLA FUDGE 150G",
        "image": "/optimized/Mintcake/Vanilla.webp",
        "url": "/products/vanilla-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "cherry-bakewell-fudge-150g",
        "name": "Cherry Bakewell Fudge 150G",
        "image": "/optimized/Mintcake/Cherry.webp",
        "url": "/products/cherry-bakewell-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "clotted-cream-fudge-150g",
        "name": "CLOTTED CREAM FUDGE 150G",
        "image": "/optimized/Mintcake/Clotted.webp",
        "url": "/products/clotted-cream-fudge-150g/index.html",
        "price": "£3.95"
      },
      {
        "id": "vanilla-fudge-bar-110g",
        "name": "Vanilla Fudge Bar 110g",
        "image": "/optimized/Mintcake/VF.webp",
        "url": "/products/vanilla-fudge-bar-110g/index.html",
        "price": "£2.50"
      },
      {
        "id": "kendal-mint-cake-170g",
        "name": "Kendal Mint Cake 170g",
        "image": "/optimized/Mintcake/170g.webp",
        "url": "/products/kendal-mint-cake-170g/index.html",
        "price": "£2.70"
      },
      {
        "id": "brown-kendal-mint-cake-170g",
        "name": "Brown Kendal Mint Cake 170g",
        "image": "/optimized/Mintcake/170gred.webp",
        "url": "/products/brown-kendal-mint-cake-170g/index.html",
        "price": "£2.70"
      },
      {
        "id": "extra-strong-white-kendal-mint-cake-170g",
        "name": "Extra Strong White Kendal Mint Cake 170g",
        "image": "/product-images/google-menu/extra-strong-white-kendal-mint-cake-170g.webp",
        "url": "/products/extra-strong-white-kendal-mint-cake-170g/index.html",
        "price": "£2.70"
      },
      {
        "id": "romneys-kendal-mint-cake-giant-white-480g",
        "name": "Romneys Kendal Mint Cake Giant White 480g",
        "image": "/product-images/google-menu/romneys-kendal-mint-cake-giant-white-480g.webp",
        "url": "/products/romneys-kendal-mint-cake-giant-white-480g/index.html",
        "price": "£2.70"
      },
      {
        "id": "triple-pack-kendal-mint-cake-227g",
        "name": "Triple Pack Kendal Mint Cake 227g",
        "image": "/optimized/Mintcake/triple.webp",
        "url": "/products/triple-pack-kendal-mint-cake-227g/index.html",
        "price": "£5.25"
      },
      {
        "id": "romney-s-strawberry-bon-bons",
        "name": "Romney’s Strawberry Bon Bons",
        "image": "/optimized/Mintcake/Strawberrybon.webp",
        "url": "/products/romney-s-strawberry-bon-bons/index.html",
        "price": "£2.90"
      },
      {
        "id": "romney-s-sweet-bag",
        "name": "ROMNEY’S Sweet Bag",
        "image": "/optimized/Mintcake/Sweetbags.webp",
        "url": "/products/romney-s-sweet-bag/index.html",
        "price": "£2.70"
      },
      {
        "id": "thank-you-cat-novelty-box-300g",
        "name": "Thank You Cat Novelty Box 300g",
        "image": "/optimized/Mintcake/Thankcat.webp",
        "url": "/products/thank-you-cat-novelty-box-300g/index.html",
        "price": "£7.85"
      },
      {
        "id": "thank-you-dog-novelty-box-300g",
        "name": "Thank You Dog Novelty Box 300g",
        "image": "/optimized/Mintcake/Thankdog.webp",
        "url": "/products/thank-you-dog-novelty-box-300g/index.html",
        "price": "£7.95"
      },
      {
        "id": "thank-ewe-novelty-box-300g",
        "name": "Thank ’Ewe’ Novelty Box 300g",
        "image": "/optimized/Mintcake/Thankewe.webp",
        "url": "/products/thank-ewe-novelty-box-300g/index.html",
        "price": "£7.95"
      },
      {
        "id": "gift-box-assorted-toffee-200g",
        "name": "Gift Box Assorted Toffee 200G",
        "image": "/optimized/Mintcake/AT.webp",
        "url": "/products/gift-box-assorted-toffee-200g/index.html",
        "price": "£5.60"
      },
      {
        "id": "gift-box-mint-cake-200g",
        "name": "Gift Box Mint Cake 200G",
        "image": "/optimized/Mintcake/MP.webp",
        "url": "/products/gift-box-mint-cake-200g/index.html",
        "price": "£5.00"
      },
      {
        "id": "gift-box-assorted-fudge-200g",
        "name": "Gift Box Assorted Fudge 200G",
        "image": "/optimized/Mintcake/AF.webp",
        "url": "/products/gift-box-assorted-fudge-200g/index.html",
        "price": "£5.60"
      },
      {
        "id": "gift-box-clotted-cream-fudge-200g",
        "name": "Gift Box Clotted Cream Fudge 200G",
        "image": "/optimized/Mintcake/CC.webp",
        "url": "/products/gift-box-clotted-cream-fudge-200g/index.html",
        "price": "£5.60"
      },
      {
        "id": "cinder-toffee-bag-150g",
        "name": "Cinder Toffee Bag 150g",
        "image": "/optimized/Mintcake/Cindert.webp",
        "url": "/products/cinder-toffee-bag-150g/index.html",
        "price": "£3.55"
      },
      {
        "id": "chocolate-coated-cinder-toffee-150g",
        "name": "Chocolate Coated Cinder Toffee 150g",
        "image": "/optimized/Mintcake/Coatedcinder.webp",
        "url": "/products/chocolate-coated-cinder-toffee-150g/index.html",
        "price": "£4.00"
      },
      {
        "id": "peanut-brittle-bar-100g",
        "name": "Peanut Brittle Bar 100g",
        "image": "/optimized/Mintcake/Peanut.webp",
        "url": "/products/peanut-brittle-bar-100g/index.html",
        "price": "£2.50"
      },
      {
        "id": "pink-white-nougat-bar-120g",
        "name": "Pink & White Nougat Bar 120g",
        "image": "/optimized/Mintcake/Pink.webp",
        "url": "/products/pink-white-nougat-bar-120g/index.html",
        "price": "£2.50"
      },
      {
        "id": "cumberland-sausage-85g",
        "name": "Cumberland Sausage 85G",
        "image": "/optimized/Mintcake/CS.webp",
        "url": "/products/cumberland-sausage-85g/index.html",
        "price": "£2.60"
      },
      {
        "id": "romney-s-sherbet-flyer-75g",
        "name": "Romney’s Sherbet Flyer 75g",
        "image": "/optimized/Mintcake/Fryer.webp",
        "url": "/products/romney-s-sherbet-flyer-75g/index.html",
        "price": "£3.40"
      },
      {
        "id": "fun-kandy-mallow-sheep-35g",
        "name": "Fun Kandy Mallow Sheep 35g",
        "image": "/product-images/google-menu/fun-kandy-mallow-sheep-35g.webp",
        "url": "/products/fun-kandy-mallow-sheep-35g/index.html",
        "price": "£2.20"
      },
      {
        "id": "walkers-original-dreamy-creamy-toffee-50g",
        "name": "Walkers Original Dreamy Creamy Toffee 50g",
        "image": "/optimized/Mintcake/LT.webp",
        "url": "/products/walkers-original-dreamy-creamy-toffee-50g/index.html",
        "price": "£1.00"
      },
      {
        "id": "lovely-liquorice-walker-s-nonsuch-toffee-bar-50g",
        "name": "Lovely Liquorice - Walker’s Nonsuch Toffee Bar 50g",
        "image": "/optimized/Mintcake/LT2.webp",
        "url": "/products/lovely-liquorice-walker-s-nonsuch-toffee-bar-50g/index.html",
        "price": "£1.00"
      }
    ]
  },
  {
    "id": "gifts",
    "name": "Lake District gifts",
    "products": [
      {
        "id": "the-lake-district-notepad-pen-set",
        "name": "The Lake District Notepad & Pen Set",
        "image": "/product-images/google-menu/the-lake-district-notepad-pen-set.webp",
        "url": "/products/the-lake-district-notepad-pen-set/index.html",
        "price": "£4.80"
      },
      {
        "id": "postcard",
        "name": "Postcard",
        "image": "/product-images/google-menu/postcard.webp",
        "url": "/products/postcard/index.html",
        "price": "£0.80"
      },
      {
        "id": "fridge-magnet",
        "name": "Fridge magnet",
        "image": "/product-images/google-menu/fridge-magnet.webp",
        "url": "/products/fridge-magnet/index.html",
        "price": "£3.00"
      },
      {
        "id": "tea-towel",
        "name": "Tea towel",
        "image": "/product-images/google-menu/tea-towel.webp",
        "url": "/products/tea-towel/index.html",
        "price": "£5.65"
      },
      {
        "id": "lake-district-mug",
        "name": "Lake District Mug",
        "image": "/product-images/google-menu/lake-district-mug.webp",
        "url": "/products/lake-district-mug/index.html",
        "price": "£6.50"
      },
      {
        "id": "lake-district-pen",
        "name": "Lake District Pen",
        "image": "/product-images/google-menu/lake-district-pen.webp",
        "url": "/products/lake-district-pen/index.html",
        "price": "£1.95"
      },
      {
        "id": "lake-district-notebook",
        "name": "Lake District Notebook",
        "image": "/product-images/google-menu/lake-district-notebook.webp",
        "url": "/products/lake-district-notebook/index.html",
        "price": "£3.50"
      },
      {
        "id": "tote-bag",
        "name": "Tote bag",
        "image": "/product-images/google-menu/tote-bag.webp",
        "url": "/products/tote-bag/index.html",
        "price": "£13.90"
      },
      {
        "id": "lake-district-coaster",
        "name": "Lake District Coaster",
        "image": "/product-images/google-menu/lake-district-coaster.webp",
        "url": "/products/lake-district-coaster/index.html",
        "price": "£2.50"
      },
      {
        "id": "lake-district-shot-glasses",
        "name": "Lake District Shot Glasses",
        "image": "/product-images/google-menu/lake-district-shot-glasses.webp",
        "url": "/products/lake-district-shot-glasses/index.html",
        "price": "£2.50"
      },
      {
        "id": "lake-district-teaspoons",
        "name": "Lake District Teaspoons",
        "image": "/product-images/google-menu/lake-district-teaspoons.webp",
        "url": "/products/lake-district-teaspoons/index.html",
        "price": "£4.99"
      },
      {
        "id": "lake-district-collectors-pin",
        "name": "Lake District Collectors Pin",
        "image": "/product-images/google-menu/lake-district-collectors-pin.webp",
        "url": "/products/lake-district-collectors-pin/index.html",
        "price": "£3.00"
      },
      {
        "id": "lake-district-embroidered-badge",
        "name": "Lake District Embroidered Badge",
        "image": "/product-images/google-menu/lake-district-embroidered-badge.webp",
        "url": "/products/lake-district-embroidered-badge/index.html",
        "price": "£3.50"
      },
      {
        "id": "keyrings",
        "name": "Keyrings",
        "image": "/product-images/google-menu/keyrings.webp",
        "url": "/products/keyrings/index.html",
        "price": "£3.25"
      },
      {
        "id": "car-stickers",
        "name": "Car Stickers",
        "image": "/product-images/google-menu/car-stickers.webp",
        "url": "/products/car-stickers/index.html",
        "price": "£2.50"
      },
      {
        "id": "self-adhesive-stickers",
        "name": "Self Adhesive Stickers",
        "image": "/product-images/google-menu/self-adhesive-stickers.webp",
        "url": "/products/self-adhesive-stickers/index.html",
        "price": "£2.50"
      },
      {
        "id": "set-of-4-hanging-ornaments",
        "name": "Peter Rabbit Hanging Ornaments (Set of 4)",
        "image": "/product-images/enesco/peter-rabbit-hanging-ornaments-set-of-4.webp",
        "url": "/products/set-of-4-hanging-ornaments/index.html",
        "price": "£24.95"
      },
      {
        "id": "beatrix-potter-stationery-set",
        "name": "Beatrix Potter Stationery Set",
        "image": "/product-images/enesco/beatrix-potter-stationery-set.webp",
        "url": "/products/beatrix-potter-stationery-set/index.html",
        "price": "£6.95"
      },
      {
        "id": "ball",
        "name": "Ball",
        "image": "/product-images/google-menu/ball.webp",
        "url": "/products/ball/index.html",
        "price": "£4.00"
      },
      {
        "id": "tennis-ball",
        "name": "Tennis ball",
        "image": "/product-images/google-menu/tennis-ball.webp",
        "url": "/products/tennis-ball/index.html",
        "price": "£1.50"
      },
      {
        "id": "fishing-net",
        "name": "Fishing net",
        "image": "/product-images/google-menu/fishing-net.webp",
        "url": "/products/fishing-net/index.html",
        "price": "£2.50"
      },
      {
        "id": "flying-ring",
        "name": "Flying ring",
        "image": "/product-images/google-menu/flying-ring.webp",
        "url": "/products/flying-ring/index.html",
        "price": "£2.00"
      },
      {
        "id": "sunglasses",
        "name": "Sunglasses",
        "image": "/product-images/google-menu/sunglasses.webp",
        "url": "/products/sunglasses/index.html",
        "price": "£6.00"
      },
      {
        "id": "sun-cream",
        "name": "Sun Cream",
        "image": "/product-images/google-menu/sun-cream.webp",
        "url": "/products/sun-cream/index.html",
        "price": "£9.99"
      },
      {
        "id": "caps-and-hats",
        "name": "Caps and Hats",
        "image": "/product-images/google-menu/caps-and-hats.webp",
        "url": "/products/caps-and-hats/index.html",
        "price": "£7.50"
      },
      {
        "id": "os-ol7-map",
        "name": "OS OL7 Map",
        "image": "/product-images/google-menu/os-ol7-map.webp",
        "url": "/products/os-ol7-map/index.html",
        "price": "£12.99"
      },
      {
        "id": "os-ol6-map",
        "name": "OS OL6 Map",
        "image": "/product-images/google-menu/os-ol6-map.webp",
        "url": "/products/os-ol6-map/index.html",
        "price": "£12.99"
      },
      {
        "id": "top-10-walks",
        "name": "Top 10 walks",
        "image": "/product-images/google-menu/top-10-walks.webp",
        "url": "/products/top-10-walks/index.html",
        "price": "£6.99"
      },
      {
        "id": "reduced-books-sale",
        "name": "Reduced books - Sale -",
        "image": "/product-images/google-menu/reduced-books-sale.webp",
        "url": "/products/reduced-books-sale/index.html",
        "price": "£3.00"
      }
    ]
  },
  {
    "id": "toys",
    "name": "Peter Rabbit & soft toys",
    "products": [
      {
        "id": "peter-rabbit",
        "name": "Peter Rabbit",
        "image": "/product-images/google-menu/peter-rabbit.webp",
        "url": "/products/peter-rabbit/index.html",
        "price": "Ask in store"
      },
      {
        "id": "peter-rabbit-medium",
        "name": "Peter Rabbit Medium",
        "image": "/product-images/enesco/peter-rabbit-medium.webp",
        "url": "/products/peter-rabbit-medium/index.html",
        "price": "£19.95"
      },
      {
        "id": "jemima-puddle-duck-keyring",
        "name": "Jemima Puddle-Duck Keyring",
        "image": "/product-images/enesco/jemima-puddle-duck-keyring.webp",
        "url": "/products/jemima-puddle-duck-keyring/index.html",
        "price": "£12.95"
      },
      {
        "id": "benjamin-bunny-plush-keyring",
        "name": "Benjamin Bunny Plush Keyring",
        "image": "/product-images/enesco/benjamin-bunny-plush-keyring.webp",
        "url": "/products/benjamin-bunny-plush-keyring/index.html",
        "price": "£12.95"
      },
      {
        "id": "benjamin-bunny-small",
        "name": "Benjamin Bunny Small",
        "image": "/product-images/enesco/benjamin-bunny-small.webp",
        "url": "/products/benjamin-bunny-small/index.html",
        "price": "£14.95"
      },
      {
        "id": "benjamin-bunny-large",
        "name": "Benjamin Bunny Large",
        "image": "/product-images/enesco/benjamin-bunny-large.webp",
        "url": "/products/benjamin-bunny-large/index.html",
        "price": "£24.95"
      },
      {
        "id": "jemima-puddle-duck-large",
        "name": "Jemima Puddle-Duck Large",
        "image": "/product-images/enesco/jemima-puddle-duck-large.webp",
        "url": "/products/jemima-puddle-duck-large/index.html",
        "price": "£24.95"
      },
      {
        "id": "jemima-puddle-duck-small",
        "name": "Jemima Puddle-Duck Small",
        "image": "/product-images/enesco/jemima-puddle-duck-small.webp",
        "url": "/products/jemima-puddle-duck-small/index.html",
        "price": "£14.95"
      },
      {
        "id": "peter-rabbit-mug",
        "name": "Peter Rabbit English Garden Mug",
        "image": "/product-images/enesco/peter-rabbit-english-garden-mug.webp",
        "url": "/products/peter-rabbit-mug/index.html",
        "price": "£9.95"
      },
      {
        "id": "peter-rabbit-playing-cards",
        "name": "Peter Rabbit Playing Cards",
        "image": "/product-images/enesco/peter-rabbit-playing-cards.webp",
        "url": "/products/peter-rabbit-playing-cards/index.html",
        "price": "£4.95"
      },
      {
        "id": "peter-rabbit-notepad-set",
        "name": "Peter Rabbit Notepad Set",
        "image": "/product-images/enesco/peter-rabbit-notepad-set.webp",
        "url": "/products/peter-rabbit-notepad-set/index.html",
        "price": "£4.95"
      },
      {
        "id": "peter-rabbit-in-gift-bag",
        "name": "Peter Rabbit in Gift Bag",
        "image": "/product-images/enesco/peter-rabbit-in-gift-bag.webp",
        "url": "/products/peter-rabbit-in-gift-bag/index.html",
        "price": "£14.95"
      },
      {
        "id": "lying-peter-rabbit-large",
        "name": "Lying Peter Rabbit Large",
        "image": "/product-images/enesco/lying-peter-rabbit-large.webp",
        "url": "/products/lying-peter-rabbit-large/index.html",
        "price": "£24.95"
      },
      {
        "id": "peter-rabbit-small",
        "name": "Peter Rabbit Small",
        "image": "/product-images/enesco/peter-rabbit-small.webp",
        "url": "/products/peter-rabbit-small/index.html",
        "price": "£14.95"
      },
      {
        "id": "peter-rabbit-large",
        "name": "Peter Rabbit Large",
        "image": "/product-images/enesco/peter-rabbit-large.webp",
        "url": "/products/peter-rabbit-large/index.html",
        "price": "£24.95"
      },
      {
        "id": "peter-rabbit-keyring",
        "name": "Peter Rabbit Keyring",
        "image": "/product-images/enesco/peter-rabbit-keyring.webp",
        "url": "/products/peter-rabbit-keyring/index.html",
        "price": "£12.95"
      },
      {
        "id": "peter-rabbit-ho-set-of-4",
        "name": "Peter Rabbit Ceramic Hanging Ornaments (Set of 4)",
        "image": "/product-images/enesco/peter-rabbit-ceramic-hanging-ornaments-set-of-4.webp",
        "url": "/products/peter-rabbit-ho-set-of-4/index.html",
        "price": "£19.95"
      },
      {
        "id": "peter-rabbit-christmas-bauble",
        "name": "Peter Rabbit Christmas Bauble",
        "image": "/product-images/enesco/peter-rabbit-christmas-bauble.webp",
        "url": "/products/peter-rabbit-christmas-bauble/index.html",
        "price": "£9.95"
      },
      {
        "id": "peter-my-1st-christmas-bauble",
        "name": "Peter My 1st Christmas Bauble",
        "image": "/product-images/enesco/peter-my-1st-christmas-bauble.webp",
        "url": "/products/peter-my-1st-christmas-bauble/index.html",
        "price": "£9.95"
      },
      {
        "id": "mrs-rabbit-peter-bauble",
        "name": "Mrs Rabbit & Peter Bauble",
        "image": "/product-images/enesco/mrs-rabbit-peter-bauble.webp",
        "url": "/products/mrs-rabbit-peter-bauble/index.html",
        "price": "£9.95"
      },
      {
        "id": "peter-and-flopsy-bauble",
        "name": "Peter and Flopsy Bauble",
        "image": "/product-images/enesco/peter-and-flopsy-bauble.webp",
        "url": "/products/peter-and-flopsy-bauble/index.html",
        "price": "£9.95"
      },
      {
        "id": "peter-rabbit-spatulas",
        "name": "Peter Rabbit Spatula Set of 2",
        "image": "/product-images/enesco/peter-rabbit-spatulas.webp",
        "url": "/products/peter-rabbit-spatulas/index.html",
        "price": "£9.95"
      },
      {
        "id": "peter-rabbit-tea-bag-tidy",
        "name": "Peter Rabbit Tea Bag Tidy",
        "image": "/product-images/enesco/peter-rabbit-tea-bag-tidy.webp",
        "url": "/products/peter-rabbit-tea-bag-tidy/index.html",
        "price": "£3.00"
      },
      {
        "id": "peter-rabbit-trinket-tray",
        "name": "Peter Rabbit Trinket Tray",
        "image": "/product-images/enesco/peter-rabbit-trinket-tray.webp",
        "url": "/products/peter-rabbit-trinket-tray/index.html",
        "price": "£3.00"
      },
      {
        "id": "peter-rabbit-mini-chopping-board",
        "name": "Peter Rabbit Mini Chopping Board",
        "image": "/product-images/enesco/peter-rabbit-mini-chopping-board.webp",
        "url": "/products/peter-rabbit-mini-chopping-board/index.html",
        "price": "£3.00"
      },
      {
        "id": "peter-rabbit-scatter-tray",
        "name": "Peter Rabbit Scatter Tray",
        "image": "/product-images/enesco/peter-rabbit-scatter-tray.webp",
        "url": "/products/peter-rabbit-scatter-tray/index.html",
        "price": "£6.50"
      },
      {
        "id": "peter-rabbit-mugs",
        "name": "Peter Rabbit Mugs",
        "image": "/product-images/google-menu/peter-rabbit-mugs.webp",
        "url": "/products/peter-rabbit-mugs/index.html",
        "price": "£9.00"
      },
      {
        "id": "peter-rabbit-double-oven-glove",
        "name": "Peter Rabbit Double Oven Glove",
        "image": "/product-images/enesco/peter-rabbit-double-oven-glove.webp",
        "url": "/products/peter-rabbit-double-oven-glove/index.html",
        "price": "£14.50"
      },
      {
        "id": "soft-toy",
        "name": "Soft toy",
        "image": "/product-images/google-menu/soft-toy.webp",
        "url": "/products/soft-toy/index.html",
        "price": "£5.95"
      },
      {
        "id": "plush-soft-toys",
        "name": "Plush soft toys",
        "image": "/product-images/google-menu/plush-soft-toys.webp",
        "url": "/products/plush-soft-toys/index.html",
        "price": "£10.00"
      },
      {
        "id": "pocket-money-toys",
        "name": "Pocket money toys",
        "image": "/product-images/google-menu/pocket-money-toys.webp",
        "url": "/products/pocket-money-toys/index.html",
        "price": "£3.50"
      }
    ]
  },
  {
    "id": "drinks",
    "name": "Chilled drinks",
    "products": [
      {
        "id": "robinsons-fruit-shoot-apple-blackcurrant-275ml",
        "name": "Robinsons Fruit Shoot Apple & Blackcurrant 275ml",
        "image": "/product-images/drinks-snacks/robinsons-fruit-shoot-apple-blackcurrant-275ml.webp",
        "url": "/products/robinsons-fruit-shoot-apple-blackcurrant-275ml/index.html",
        "price": "£1.00"
      },
      {
        "id": "robinsons-fruit-shoot-orange-juice-275ml",
        "name": "Robinsons Fruit Shoot Orange Juice 275ml",
        "image": "/product-images/drinks-snacks/robinsons-fruit-shoot-orange-juice-275ml.webp",
        "url": "/products/robinsons-fruit-shoot-orange-juice-275ml/index.html",
        "price": "£1.00"
      },
      {
        "id": "harrogate-spring-bottled-water-500ml",
        "name": "Harrogate Spring Bottled Water 500ml",
        "image": "/product-images/drinks-snacks/harrogate-spring-bottled-water-500ml.webp",
        "url": "/products/harrogate-spring-bottled-water-500ml/index.html",
        "price": "£1.50"
      },
      {
        "id": "harrogate-spring-sparkling-water-500ml",
        "name": "Harrogate Spring Sparkling Water 500ml",
        "image": "/product-images/drinks-snacks/harrogate-spring-sparkling-water-500ml.webp",
        "url": "/products/harrogate-spring-sparkling-water-500ml/index.html",
        "price": "£1.50"
      },
      {
        "id": "coca-cola-original-taste-500ml",
        "name": "Coca-Cola Original Taste 500ml",
        "image": "/product-images/drinks-snacks/coca-cola-original-taste-500ml.webp",
        "url": "/products/coca-cola-original-taste-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "coca-cola-zero-500ml",
        "name": "Coca-Cola Zero Sugar 500ml",
        "image": "/product-images/drinks-snacks/coca-cola-zero-500ml.webp",
        "url": "/products/coca-cola-zero-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "diet-coke-500ml",
        "name": "Diet Coke 500ml",
        "image": "/product-images/drinks-snacks/diet-coke-500ml.webp",
        "url": "/products/diet-coke-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "coca-cola-cherry-500ml",
        "name": "Coca-Cola Cherry 500ml",
        "image": "/product-images/drinks-snacks/coca-cola-cherry-500ml.webp",
        "url": "/products/coca-cola-cherry-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "fanta-icy-lemon-500ml",
        "name": "Fanta Lemon 500ml",
        "image": "/product-images/drinks-snacks/fanta-icy-lemon-500ml.webp",
        "url": "/products/fanta-icy-lemon-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "fanta-orange-500ml",
        "name": "Fanta Orange 500ml",
        "image": "/product-images/drinks-snacks/fanta-orange-500ml.webp",
        "url": "/products/fanta-orange-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "fanta-zero-orange-500ml",
        "name": "Fanta Zero Orange 500ml",
        "image": "/product-images/drinks-snacks/fanta-zero-orange-500ml.webp",
        "url": "/products/fanta-zero-orange-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "irn-bru-500ml",
        "name": "IRN-BRU 500ml",
        "image": "/product-images/drinks-snacks/irn-bru-500ml.webp",
        "url": "/products/irn-bru-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "dr-pepper-500ml",
        "name": "Dr Pepper 500ml",
        "image": "/product-images/drinks-snacks/dr-pepper-500ml.webp",
        "url": "/products/dr-pepper-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "lucozade-sport-raspberry-500ml",
        "name": "Lucozade Sport Raspberry 500ml",
        "image": "/product-images/drinks-snacks/lucozade-sport-raspberry-500ml.webp",
        "url": "/products/lucozade-sport-raspberry-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "lucozade-sport-orange-500ml",
        "name": "Lucozade Sport Orange 500ml",
        "image": "/product-images/drinks-snacks/lucozade-sport-orange-500ml.webp",
        "url": "/products/lucozade-sport-orange-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "oasis-summer-fruits-500ml",
        "name": "Oasis Summer Fruits 500ml",
        "image": "/product-images/drinks-snacks/oasis-summer-fruits-500ml.webp",
        "url": "/products/oasis-summer-fruits-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "oasis-citrus-punch-500ml",
        "name": "Oasis Citrus Punch 500ml",
        "image": "/product-images/drinks-snacks/oasis-citrus-punch-500ml.webp",
        "url": "/products/oasis-citrus-punch-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "red-bull-energy-drink-250ml",
        "name": "Red Bull Energy Drink 250ml",
        "image": "/product-images/drinks-snacks/red-bull-energy-drink-250ml.webp",
        "url": "/products/red-bull-energy-drink-250ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "sprite-original-500ml",
        "name": "Sprite Original 500ml",
        "image": "/product-images/drinks-snacks/sprite-original-500ml.webp",
        "url": "/products/sprite-original-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "ribena-blackcurrant-500ml",
        "name": "Ribena Blackcurrant 500ml",
        "image": "/product-images/drinks-snacks/ribena-blackcurrant-500ml.webp",
        "url": "/products/ribena-blackcurrant-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "tango-orange-500ml",
        "name": "Tango Orange 500ml",
        "image": "/product-images/drinks-snacks/tango-orange-500ml.webp",
        "url": "/products/tango-orange-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "vimto-fizzy-500ml",
        "name": "Vimto Fizzy 500ml",
        "image": "/product-images/drinks-snacks/vimto-fizzy-500ml.webp",
        "url": "/products/vimto-fizzy-500ml/index.html",
        "price": "£2.20"
      },
      {
        "id": "dr-pepper-can-330ml",
        "name": "Dr Pepper Can 330ml",
        "image": "/product-images/drinks-snacks/dr-pepper-can-330ml.webp",
        "url": "/products/dr-pepper-can-330ml/index.html",
        "price": "£1.50"
      },
      {
        "id": "diet-coke-can-330ml",
        "name": "Diet Coke Can 330ml",
        "image": "/product-images/drinks-snacks/diet-coke-can-330ml.webp",
        "url": "/products/diet-coke-can-330ml/index.html",
        "price": "£1.50"
      },
      {
        "id": "fanta-lemon-can-gb",
        "name": "Fanta Lemon Can (GB)",
        "image": "/product-images/drinks-snacks/fanta-lemon-can-gb.webp",
        "url": "/products/fanta-lemon-can-gb/index.html",
        "price": "£1.50"
      },
      {
        "id": "coca-cola-original-can-330ml",
        "name": "Coca-Cola Original Can 330ml",
        "image": "/product-images/drinks-snacks/coca-cola-original-can-330ml.webp",
        "url": "/products/coca-cola-original-can-330ml/index.html",
        "price": "£1.50"
      },
      {
        "id": "coca-cola-cherry-can-330ml",
        "name": "Coca-Cola Cherry can 330ml",
        "image": "/product-images/drinks-snacks/coca-cola-cherry-can-330ml.webp",
        "url": "/products/coca-cola-cherry-can-330ml/index.html",
        "price": "£1.50"
      },
      {
        "id": "fanta-orange-can-330ml",
        "name": "Fanta Orange Can 330ml",
        "image": "/product-images/drinks-snacks/fanta-orange-can-330ml.webp",
        "url": "/products/fanta-orange-can-330ml/index.html",
        "price": "£1.50"
      },
      {
        "id": "r-whites-lemonade-cans",
        "name": "R White’s Lemonade Can 330ml",
        "image": "/product-images/drinks-snacks/r-whites-lemonade-cans.webp",
        "url": "/products/r-whites-lemonade-cans/index.html",
        "price": "£1.50"
      }
    ]
  },
  {
    "id": "coffee",
    "name": "Coffee & hot drinks",
    "products": [
      {
        "id": "Espresso.html",
        "name": "Double Espresso",
        "image": "/optimized/hotdrinks/espresso.webp",
        "url": "/hotdrinks/Espresso.html",
        "price": "£2.50"
      },
      {
        "id": "Americano.html",
        "name": "Americano",
        "image": "/optimized/hotdrinks/americano.webp",
        "url": "/hotdrinks/Americano.html",
        "price": "£3.00"
      },
      {
        "id": "Latte.html",
        "name": "Latte",
        "image": "/optimized/hotdrinks/latte.webp",
        "url": "/hotdrinks/Latte.html",
        "price": "£3.50"
      },
      {
        "id": "Cappuccino.html",
        "name": "Cappuccino",
        "image": "/optimized/hotdrinks/cappuccino.webp",
        "url": "/hotdrinks/Cappuccino.html",
        "price": "£3.50"
      },
      {
        "id": "Flatwhite.html",
        "name": "Flat White",
        "image": "/optimized/hotdrinks/flatwhite.webp",
        "url": "/hotdrinks/Flatwhite.html",
        "price": "£3.50"
      },
      {
        "id": "Flavoured.html",
        "name": "Flavoured Coffee",
        "image": "/optimized/hotdrinks/latte.webp",
        "url": "/hotdrinks/Flavoured.html",
        "price": "£4.20"
      },
      {
        "id": "Decaf.html",
        "name": "Decaf Coffee",
        "image": "/optimized/hotdrinks/decaf.webp",
        "url": "/hotdrinks/Decaf.html",
        "price": "£3.00"
      },
      {
        "id": "Mocha.html",
        "name": "Mocha",
        "image": "/optimized/hotdrinks/mocha.webp",
        "url": "/hotdrinks/Mocha.html",
        "price": "£4.00"
      },
      {
        "id": "Hot-Chocolate.html",
        "name": "Hot Chocolate",
        "image": "/optimized/hotdrinks/hotchocolate.webp",
        "url": "/hotdrinks/Hot-Chocolate.html",
        "price": "£3.50"
      },
      {
        "id": "Tea.html",
        "name": "Tea",
        "image": "/optimized/hotdrinks/tea.webp",
        "url": "/hotdrinks/Tea.html",
        "price": "£3.00"
      }
    ]
  }
];
export const FLAVOURS=[
  {
    "id": "thunder",
    "name": "Thunder & Lightning",
    "image": "/optimized/Icecream/Thunder.webp",
    "url": "/Icecream/thunder.html",
    "color": 14463873,
    "accent": 9920573
  },
  {
    "id": "sticky",
    "name": "Cartmel Sticky Toffee Pudding",
    "image": "/optimized/Icecream/Sticky.webp",
    "url": "/Icecream/sticky.html",
    "color": 12815443,
    "accent": 8474926
  },
  {
    "id": "blackcurrant",
    "name": "Blackcurrant & Cream",
    "image": "/optimized/Icecream/Blackcurrant.webp",
    "url": "/Icecream/blackcurrant.html",
    "color": 15785185,
    "accent": 7878238
  },
  {
    "id": "pistachio",
    "name": "Pistachio",
    "image": "/optimized/Icecream/Pistachio.webp",
    "url": "/Icecream/pistachio.html",
    "color": 12043153,
    "accent": 7503947
  },
  {
    "id": "jersey",
    "name": "Double Jersey",
    "image": "/optimized/Icecream/jersey.webp",
    "url": "/Icecream/jersey.html",
    "color": 16048826,
    "accent": 16048826
  },
  {
    "id": "raspberry",
    "name": "Raspberry Pavlova",
    "image": "/optimized/Icecream/Raspberry.webp",
    "url": "/Icecream/raspberry.html",
    "color": 15775419,
    "accent": 12403306
  },
  {
    "id": "crushed",
    "name": "Crushed Strawberry",
    "image": "/optimized/Icecream/Crushed.webp",
    "url": "/Icecream/crushed.html",
    "color": 15045273,
    "accent": 12139601
  },
  {
    "id": "biscoff",
    "name": "Biscoff",
    "image": "/optimized/Icecream/Biscoff.webp",
    "url": "/Icecream/biscoff.html",
    "color": 13998679,
    "accent": 9920048
  },
  {
    "id": "rum",
    "name": "Rum & Raisin",
    "image": "/optimized/Icecream/Rum.webp",
    "url": "/Icecream/rum.html",
    "color": 15258534,
    "accent": 7950653
  },
  {
    "id": "mint",
    "name": "Mint Choc Chip",
    "image": "/optimized/Icecream/Mint.webp",
    "url": "/Icecream/mint.html",
    "color": 12769457,
    "accent": 5059881
  },
  {
    "id": "choc",
    "name": "Death by Chocolate",
    "image": "/optimized/Icecream/Choc.webp",
    "url": "/Icecream/choc.html",
    "color": 9197114,
    "accent": 5058598
  },
  {
    "id": "cookies",
    "name": "Cookies",
    "image": "/optimized/Icecream/Cookies.webp",
    "url": "/Icecream/cookies.html",
    "color": 14997175,
    "accent": 7293493
  }
] as const;
export type FlavourId=typeof FLAVOURS[number]['id'];
export type IceOrder={flavours:FlavourId[];vessel:'cone'|'tub'};
// Nine virtual display flavours match the existing exterior board, not a live stock feed.
export const DISPLAY_FLAVOURS:readonly FlavourId[]=['jersey','thunder','raspberry','sticky','mint','choc','blackcurrant','biscoff','cookies'];
export const DEFAULT_ICE:IceOrder={flavours:['jersey'],vessel:'cone'};
export const ICE_PRICES=[350,650,800] as const;
export function icePrice(count:number){return ICE_PRICES[Math.max(0,Math.min(2,count-1))];}
export function validIceOrder(order:IceOrder){return !!order&&['cone','tub'].includes(order.vessel)&&Array.isArray(order.flavours)&&order.flavours.length>=1&&order.flavours.length<=3&&Array.from(order.flavours).every(id=>DISPLAY_FLAVOURS.includes(id));}
export function flavour(id:FlavourId){return FLAVOURS.find(f=>f.id===id)??FLAVOURS.find(f=>f.id==='jersey')!;}

export function shelfSectionForSlot(zone:string,category:string,slot:string){if(/^slot__rear-treats-and-guides-r3-c0[456]$/.test(slot))return 'mint';if(zone.startsWith('fridge')||category==='bottles'||category==='chilled_food')return 'drinks';if(zone.startsWith('rear-treats')||category==='local_packaged')return 'treats';if(category==='soft_toys')return 'toys';if(zone.includes('coffee'))return 'coffee';return 'gifts';}
export function productForSlot(zone:string,category:string,slot:string){const section=SHELF_SECTIONS.find(s=>s.id===shelfSectionForSlot(zone,category,slot));if(!section?.products.length)return undefined;const mint=slot.match(/r3-c0([456])$/);const hash=[...slot].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);return section.products[section.id==='mint'&&mint?Number(mint[1])-4:hash%section.products.length];}
