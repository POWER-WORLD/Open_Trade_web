export class ProductController {
  constructor({ productService }) {
    this.productService = productService;
  }

  addProduct = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.productService.addProduct({
      sellerId,
      shopId,
      payload: req.body
    });

    return res.status(201).json(result);
  };

  getProducts = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.productService.getProducts({
      sellerId,
      shopId,
      filters: {
        status: req.query.status,
        category: req.query.category,
        subcategory: req.query.subcategory,
        search: req.query.search
      }
    });

    return res.json(result);
  };

  updateProduct = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.productService.updateProduct({
      sellerId,
      shopId,
      productId: req.params.productId,
      payload: req.body
    });

    return res.json(result);
  };

  deleteProduct = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.productService.deleteProduct({
      sellerId,
      shopId,
      productId: req.params.productId
    });

    return res.json(result);
  };

  changeProductStatus = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.productService.changeProductStatus({
      sellerId,
      shopId,
      productId: req.params.productId,
      status: req.body.status
    });

    return res.json(result);
  };
}
