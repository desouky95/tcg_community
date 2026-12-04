import { model } from "@medusajs/framework/utils";

const AdminPushDevice = model
  .define("admin_push_device", {
    id: model.id({ prefix: "apdev" }).primaryKey(),
    user_id: model.text().index(),
    token: model.text(),
  })
  .indexes([{ on: ["token"], unique: true, where: "deleted_at IS NULL" }]);

export default AdminPushDevice;
