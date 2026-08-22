import { paginationQuerySchema, PAGINATION } from '@taskflow/shared';

describe('Unit Test: Pagination Logic & Helper Validation', () => {
  it('should apply default page and limit when not specified', () => {
    const parsed = paginationQuerySchema.parse({});
    expect(parsed.page).toBe(PAGINATION.DEFAULT_PAGE);
    expect(parsed.limit).toBe(PAGINATION.DEFAULT_LIMIT);
  });

  it('should enforce maximum pagination limit of 100 to prevent DoS', () => {
    expect(() =>
      paginationQuerySchema.parse({
        page: 1,
        limit: 500, // Exceeds 100 limit
      })
    ).toThrow();
  });

  it('should encode and decode base64 cursor strings correctly', () => {
    const timestamp = new Date('2026-08-22T10:00:00.000Z').toISOString();
    const cursor = Buffer.from(timestamp).toString('base64');

    expect(typeof cursor).toBe('string');

    const decoded = Buffer.from(cursor, 'base64').toString('utf8');
    expect(decoded).toBe(timestamp);
    expect(new Date(decoded).getTime()).toBe(new Date(timestamp).getTime());
  });

  it('should validate query filters for status, priority, and date ranges', () => {
    const validQuery = {
      page: 2,
      limit: 15,
      status: 'in_progress',
      priority: 'urgent',
      dueDateStart: '2026-08-01',
      dueDateEnd: '2026-08-31',
    };

    const parsed = paginationQuerySchema.parse(validQuery);
    expect(parsed.status).toBe('in_progress');
    expect(parsed.priority).toBe('urgent');
  });
});
