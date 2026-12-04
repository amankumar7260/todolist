import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Model } from 'mongoose';
import { TodoDocument } from './todo.schema.js';
import { TodoService } from './todo.service.js';

describe('TodoService', () => {
  const id = '674c1a2b9f1e2c0012345678';

  it('returns todos sorted newest first', async () => {
    const exec = vi.fn().mockResolvedValue([]);
    const sort = vi.fn().mockReturnValue({ exec });
    const find = vi.fn().mockReturnValue({ sort });
    const model = { find } as unknown as Model<TodoDocument>;

    const service = new TodoService(model);

    await expect(service.findAll()).resolves.toEqual([]);
    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it('rejects an empty title', async () => {
    const model = {} as Model<TodoDocument>;
    const service = new TodoService(model);

    await expect(service.create('   ')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects malformed ids', async () => {
    const model = {} as Model<TodoDocument>;
    const service = new TodoService(model);

    await expect(service.update('bad-id', { completed: true })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('returns not found when updating a missing todo', async () => {
    const exec = vi.fn().mockResolvedValue(null);
    const findByIdAndUpdate = vi.fn().mockReturnValue({ exec });
    const model = { findByIdAndUpdate } as unknown as Model<TodoDocument>;
    const service = new TodoService(model);

    await expect(service.update(id, { completed: true })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(findByIdAndUpdate).toHaveBeenCalledWith(
      id,
      { completed: true },
      { returnDocument: 'after', runValidators: true },
    );
  });

  it('returns not found when deleting a missing todo', async () => {
    const exec = vi.fn().mockResolvedValue(null);
    const findByIdAndDelete = vi.fn().mockReturnValue({ exec });
    const model = { findByIdAndDelete } as unknown as Model<TodoDocument>;
    const service = new TodoService(model);

    await expect(service.remove(id)).rejects.toBeInstanceOf(NotFoundException);
  });
});
