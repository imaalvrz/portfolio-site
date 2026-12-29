import type { MDXComponents } from 'mdx/types';

const components: MDXComponents = {
  h2: (props) => <h2 className="mt-section text-heading font-semibold" {...props} />,
  p: (props) => <p className="mt-block" {...props} />,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
