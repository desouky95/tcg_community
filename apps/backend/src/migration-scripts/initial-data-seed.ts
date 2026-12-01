import { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils";
import { createUserAccountWorkflow } from "@medusajs/medusa/core-flows";

export default async function initial_data_seed({
  container,
}: {
  container: MedusaContainer;
}) {
  const email = "admin@nextpull.com";
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const [user] = await container.resolve(Modules.USER).listUsers({ email });
  if (user) {
    logger.info("Admin user already exists.");
    return;
  }

  // A previous run can stop after registering the identity, so reuse it instead of registering again.
  const authService = container.resolve(Modules.AUTH);
  const [provider] = await authService.listProviderIdentities({ entity_id: email, provider: "emailpass" });
  let authIdentityId = provider?.auth_identity_id;
  if (!authIdentityId) {
    const { authIdentity, error } = await authService.register("emailpass", {
      body: { email, password: "1234" },
    });
    if (error || !authIdentity) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, error || "Failed to register admin identity.");
    }
    authIdentityId = authIdentity.id;
  }

  await createUserAccountWorkflow(container).run({
    input: { authIdentityId, userData: { email } },
  });

  logger.info("Admin user created.");
}
