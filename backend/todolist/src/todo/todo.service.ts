import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Todo, TodoDocument } from './todo.schema.js';

export interface TodoUpdate {
  title?: string;
  completed?: boolean;
}

@Injectable()
export class TodoService {
  constructor(
    @InjectModel(Todo.name)
    private readonly todoModel: Model<TodoDocument>,
  ) {}

  async findAll(): Promise<TodoDocument[]> {
    return this.todoModel.find().sort({ createdAt: -1 }).exec();
  }

  async findOne(id:string): Promise<TodoDocument> {
    this.validateId(id);

    const todo = await this.todoModel.findById(id).exec();
    if(!todo){
      throw new NotFoundException('Todo not found');

    }
    return todo;
  }

  async create(title: string): Promise<TodoDocument> {
    const normalizedTitle = title.trim();
    if (!normalizedTitle) {
      throw new BadRequestException('Title must not be empty');
    }

    return new this.todoModel({
      title: normalizedTitle,
      completed: false,
    }).save();
  }

  async update(id: string, data: TodoUpdate): Promise<TodoDocument> {
    this.validateId(id);

    if (!data || (data.title === undefined && data.completed === undefined)) {
      throw new BadRequestException(
        'At least one of title or completed must be provided',
      );
    }

    if (data.title !== undefined) {
      const normalizedTitle = data.title.trim();
      if (!normalizedTitle) {
        throw new BadRequestException('Title must not be empty');
      }
      data.title = normalizedTitle;
    }

    const updated = await this.todoModel
      .findByIdAndUpdate(id, data, {
        returnDocument: 'after',
        runValidators: true,
      })
      .exec();

    if (!updated) {
      throw new NotFoundException('Todo not found');
    }

    return updated;
  }

  async remove(id: string): Promise<{ deleted: true }> {
    this.validateId(id);

    const deleted = await this.todoModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw new NotFoundException('Todo not found');
    }

    return { deleted: true };
  }

  private validateId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid todo id');
    }
  }
}
