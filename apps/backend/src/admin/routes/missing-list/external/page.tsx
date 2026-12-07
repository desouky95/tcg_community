import { CreateForm } from "../components/create-form";

const ExternalMissingListPage = () => <CreateForm source="external" />;
export const handle = { breadcrumb: () => "Create from collection" };
export default ExternalMissingListPage;
