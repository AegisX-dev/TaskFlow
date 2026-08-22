import { assignTaskSchema, bulkUpdateTaskStatusSchema } from '@taskflow/shared';

describe('Unit Test: Task Assignment & Bulk Operation Validation', () => {
  it('should validate valid UUID for task assignment', () => {
    const validUuid = '123e4567-e89b-12d3-a456-426614174000';
    const parsed = assignTaskSchema.parse({ userId: validUuid });
    expect(parsed.userId).toBe(validUuid);
  });

  it('should reject invalid non-UUID strings for assignment', () => {
    expect(() =>
      assignTaskSchema.parse({
        userId: 'not-a-valid-uuid',
      })
    ).toThrow();
  });

  it('should validate bulk status update payload array and status enum', () => {
    const payload = {
      taskIds: [
        '123e4567-e89b-12d3-a456-426614174000',
        '223e4567-e89b-12d3-a456-426614174001',
      ],
      status: 'done' as const,
    };

    const parsed = bulkUpdateTaskStatusSchema.parse(payload);
    expect(parsed.taskIds).toHaveLength(2);
    expect(parsed.status).toBe('done');
  });

  it('should reject bulk update with empty taskIds array', () => {
    expect(() =>
      bulkUpdateTaskStatusSchema.parse({
        taskIds: [],
        status: 'done',
      })
    ).toThrow();
  });
});
