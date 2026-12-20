'use client';

import { use } from 'react';
import { DOC_TYPE_LIST, MASTERS } from '@sumesh/domain';
import { DocList } from '@/components/erp/doc-list';
import { DocForm } from '@/components/erp/doc-form';
import { MasterList } from '@/components/erp/master-list';
import { MasterForm } from '@/components/erp/master-form';
import { Empty } from '@/components/erp/kit';

/**
 * Every document type and master gets its list at `route` and its record at
 * `route/new` or `route/:id`, resolved from the registries in @sumesh/domain.
 */
export default function Resolve({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = use(params);
  const path = '/' + slug.join('/');
  for (const d of DOC_TYPE_LIST) {
    if (path === d.route) return <DocList key={d.code} type={d.code} />;
    if (path.startsWith(d.route + '/')) {
      const rest = path.slice(d.route.length + 1);
      if (!rest.includes('/')) return <DocForm key={`${d.code}:${rest}`} type={d.code} id={rest === 'new' ? null : rest} />;
    }
  }
  for (const m of Object.values(MASTERS)) {
    if (path === m.route) return <MasterList key={m.key} entity={m.key} />;
    if (path.startsWith(m.route + '/')) {
      const rest = path.slice(m.route.length + 1);
      if (rest === 'new' || (rest.endsWith('/edit') && m.key === 'machines')) return <MasterForm key={`${m.key}:${rest}`} entity={m.key} id={rest === 'new' ? null : rest.replace(/\/edit$/, '')} />;
      if (!rest.includes('/') && m.key !== 'machines') return <MasterForm key={`${m.key}:${rest}`} entity={m.key} id={rest} />;
    }
  }
  return <Empty>This screen does not exist. Use Ctrl+K to find what you need.</Empty>;
}
