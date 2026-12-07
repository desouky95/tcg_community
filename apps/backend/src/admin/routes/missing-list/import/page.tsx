import { CreateForm } from "../components/create-form";

const ImportMissingListPage = () => <CreateForm source="csv" />;
export const handle = { breadcrumb: () => "Import CSV" };
export default ImportMissingListPage;
