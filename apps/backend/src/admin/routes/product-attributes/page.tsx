import { defineRouteConfig } from '@medusajs/admin-sdk';
import { Tag } from '@medusajs/icons';
import { Container, Heading, Text } from '@medusajs/ui';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { sdk } from '../../lib/client';

type Attribute = { id: string; handle: string; label: string; values: { id: string }[] };

const ProductAttributesPage = () => {
  const attributes = useQuery({
    queryKey: ['product-attributes'],
    queryFn: () => sdk.client.fetch<{ product_attributes: Attribute[] }>('/admin/product-attributes'),
  });

  return <div className="flex flex-col gap-3">
    <Container className="px-6 py-4">
      <Heading level="h1">Product attributes</Heading>
      <Text size="small" className="mt-1 text-ui-fg-subtle">Lookup values used for product filtering. Open an attribute to manage its values.</Text>
    </Container>
    {attributes.isLoading && <Text size="small" role="status">Loading attributes…</Text>}
    {attributes.isError && <Text size="small" role="alert">Attributes could not be loaded. {attributes.error.message}</Text>}
    {attributes.data && <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {attributes.data.product_attributes.map((attribute) => <li key={attribute.id}>
        <Link to={`/product-attributes/${attribute.id}`} className="block rounded-lg focus-visible:shadow-borders-focus outline-none">
          <Container className="px-6 py-4 transition-colors hover:bg-ui-bg-base-hover">
            <Heading level="h2">{attribute.label}</Heading>
            <Text size="small" className="mt-1 text-ui-fg-subtle">
              {attribute.values.length} {attribute.values.length === 1 ? 'value' : 'values'}
            </Text>
          </Container>
        </Link>
      </li>)}
    </ul>}
  </div>;
};

export const config = defineRouteConfig({ label: 'Product attributes', icon: Tag });
export const handle = { breadcrumb: () => 'Product attributes' };
export default ProductAttributesPage;
