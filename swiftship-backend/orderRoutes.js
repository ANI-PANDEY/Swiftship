const router = require("express").Router();
const { trackOrder, createOrder } = require("./orderController");

router.get("/:orderId", trackOrder);
router.post("/create", createOrder);

module.exports = router;
