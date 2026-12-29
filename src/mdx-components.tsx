import type { MDXComponents } from 'mdx/types';
import { MetricList } from '@/ui/metric-list';

const components: MDXComponents = {
  h2: (props) => <h2 className="mt-section text-heading font-semibold" {...props} />,
  h3: (props) => <h3 className="mt-block font-semibold" {...props} />,
  p: (props) => <p className="mt-block" {...props} />,
  ul: (props) => <ul className="mt-block list-disc pl-6" {...props} />,
  a: (props) => <a className="underline" {...props} />,
  MetricList,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
