import { ModuleProvider, Modules } from "@medusajs/framework/utils";
import FcmNotificationProvider from "./service";

export default ModuleProvider(Modules.NOTIFICATION, {
  services: [FcmNotificationProvider],
});
