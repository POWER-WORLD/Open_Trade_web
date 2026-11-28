import { SellerShop } from '../account/entities/SellerShopEntity.js';
import { resolveAuthorizedShopId, sendWithETag } from '../../utils/apiHelpers.js';

export class ProductController {
  constructor({ productService }) {
    this.productService = productService;
  }

  resolveShopId = async (req, seller_id) => {
    const requestedShopId =
      req.query?.shop_id ||
      req.body?.shop_id ||
      req.headers?.['x-shop-id'] ||
      null;

    return resolveAuthorizedShopId({
      auth: req.auth,
      requestedShopId,
      lookupShopBySellerId: async (sid) => {
        const shop = await SellerShop.findOne({ seller_id: sid }).select('shop_id').lean();
        return shop?.shop_id || null;
      }
    });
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
        search: req.query.search,
        page: req.query.page,
        limit: req.query.limit
      }
    });

    return sendWithETag(req, res, result, { maxAge: 0 });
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
