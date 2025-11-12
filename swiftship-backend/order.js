const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  userId: String,
  orderId: String,
  status: String,
  address: String,
  items: Array,
});

module.exports = mongoose.model("Order", orderSchema);
// here is the order model