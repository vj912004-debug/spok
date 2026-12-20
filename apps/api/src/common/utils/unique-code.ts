type CodeDelegate = {
  count: (args?: any) => Promise<number>;
  findFirst: (args: any) => Promise<unknown>;
};

/**
 * Generates PREFIX-0001 style codes using count + padStart, skipping any code that
 * already exists (e.g. after rows were deleted) so unique constraints never collide.
 */
export async function generateCode(
  prefix: string,
  delegate: CodeDelegate,
  field: string,
  countWhere?: Record<string, unknown>,
  width = 4,
) {
  let n = (await delegate.count(countWhere ? { where: countWhere } : undefined)) + 1;
  for (;;) {
    const code = `${prefix}-${String(n).padStart(width, '0')}`;
    const found = await delegate.findFirst({ where: { [field]: code }, select: { id: true } });
    if (!found) return code;
    n++;
  }
}
