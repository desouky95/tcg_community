import { MedusaService } from "@medusajs/framework/utils";

import AdminPushDevice from "./models/admin-push-device";

class AdminPushModuleService extends MedusaService({ AdminPushDevice }) {}

export default AdminPushModuleService;
