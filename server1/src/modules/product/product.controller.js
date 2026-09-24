import { SellerShop } from '../account/entities/SellerShopEntity.js';

export class ProductController {
  constructor({ productService }) {
    this.productService = productService;
  }

  resolveShopId = async (req, seller_id) => {
    if (req.auth?.shop_id) return req.auth.shop_id;
    if (req.query?.shop_id) return req.query.shop_id;
    if (req.body?.shop_id) return req.body.shop_id;
    if (req.headers?.['x-shop-id']) return req.headers['x-shop-id'];

    if (seller_id) {
      const shop = await SellerShop.findOne({
        $or: [{ seller_id }, { sellerId: seller_id }]
      }).lean();
      if (shop?.shop_id || shop?.shopId) {
        return shop.shop_id || shop.shopId;
      }
    }
    return null;
  };

  addProduct = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = await this.resolveShopId(req, seller_id);

    const result = await this.productService.addProduct({
      seller_id,
      shop_id,
      payload: req.body
    });

    return res.status(201).json(result);
  };

  getProducts = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = await this.resolveShopId(req, seller_id);

    const result = await this.productService.getProducts({
      seller_id,
      shop_id,
      filters: {
        status: req.query.product_status,
        category: req.query.product_category_id,
        subcategory: req.query.product_subcategory_id,
        search: req.query.search
      }
    });

    return res.json(result);
  };

  updateProduct = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = await this.resolveShopId(req, seller_id);

    const result = await this.productService.updateProduct({
      seller_id,
      shop_id,
      product_id: req.params.product_id,
      payload: req.body
    });

    return res.json(result);
  };

  deleteProduct = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = await this.resolveShopId(req, seller_id);

    const result = await this.productService.deleteProduct({
      seller_id,
      shop_id,
      product_id: req.params.product_id
    });

    return res.json(result);
  };

  changeProductStatus = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = await this.resolveShopId(req, seller_id);

    const result = await this.productService.changeProductStatus({
      seller_id,
      shop_id,
      product_id: req.params.product_id,
      product_status: req.body.product_status
    });

    return res.json(result);
  };
}
