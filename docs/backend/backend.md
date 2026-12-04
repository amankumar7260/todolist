NestJS Backend Guide (backend.md)

Stack: NestJS + Mongoose + MongoDB Atlas

Port: 4000

1. Folder Structure

All backend feature files (controller, module, service, and schema) live inside a single src/todo/ folder for simplicity:

todo-backend/
├── src/
│   ├── todo/                  # Single folder for all todo files
│   │   ├── todo.schema.ts     # MongoDB document structure
│   │   ├── todo.service.ts    # Database CRUD logic
│   │   ├── todo.controller.ts # REST API routes
│   │   └── todo.module.ts     # Bundles schema, controller, and service
│   ├── app.module.ts          # Root module (DB connection & TodoModule)
│   └── main.ts                # App entry point & CORS setup
├── .env                       # MongoDB Atlas connection string
└── package.json


2. Setup & Installation

# 1. Create a new NestJS project
npx @nestjs/cli new todo-backend
cd todo-backend

# 2. Install Mongoose and Config packages
npm install @nestjs/mongoose mongoose @nestjs/config


Create a .env file in the todo-backend/ root directory:

MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/todoapp?retryWrites=true&w=majority
PORT=4000


3. Single-Folder Code (src/todo/)

3.1 Schema (src/todo/todo.schema.ts)

Defines the shape of a task stored in MongoDB Atlas.

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TodoDocument = HydratedDocument<Todo>;

// timestamps: true automatically adds createdAt and updatedAt fields
@Schema({ timestamps: true })
export class Todo {
  @Prop({ required: true, trim: true }) // Task text (required, whitespace trimmed)
  title: string;

  @Prop({ default: false }) // Defaults to incomplete when created
  completed: boolean;
}

export const TodoSchema = SchemaFactory.createForClass(Todo);


3.2 Service (src/todo/todo.service.ts)

Handles all direct communication with MongoDB Atlas.

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Todo, TodoDocument } from './todo.schema';

@Injectable()
export class TodoService {
  // Inject the Mongoose Todo model to run database queries
  constructor(@InjectModel(Todo.name) private todoModel: Model<TodoDocument>) {}

  // Fetch all tasks from DB, sorted newest first
  async findAll(): Promise<Todo[]> {
    return this.todoModel.find().sort({ createdAt: -1 }).exec();
  }

  // Create and save a new task in DB
  async create(title: string): Promise<Todo> {
    const newTodo = new this.todoModel({ title });
    return newTodo.save();
  }

  // Update title or completed status by MongoDB _id
  async update(id: string, data: { title?: string; completed?: boolean }): Promise<Todo> {
    // { new: true } returns the updated document instead of the old one
    const updated = await this.todoModel.findByIdAndUpdate(id, data, { new: true }).exec();
    if (!updated) throw new NotFoundException('Todo not found');
    return updated;
  }

  // Delete a task from DB by MongoDB _id
  async remove(id: string): Promise<void> {
    const deleted = await this.todoModel.findByIdAndDelete(id).exec();
    if (!deleted) throw new NotFoundException('Todo not found');
  }
}


3.3 Controller (src/todo/todo.controller.ts)

Exposes HTTP endpoints for the Next.js frontend.

import { Controller, Get, Post, Patch, Delete, Body, Param } from '@nestjs/common';
import { TodoService } from './todo.service';

@Controller('todos') // Base route: http://localhost:4000/todos
export class TodoController {
  constructor(private readonly todoService: TodoService) {}

  // GET /todos -> Fetch all tasks on frontend startup
  @Get()
  findAll() {
    return this.todoService.findAll();
  }

  // POST /todos -> Add a new task to DB
  @Post()
  create(@Body('title') title: string) {
    return this.todoService.create(title);
  }

  // PATCH /todos/:id -> Modify title or toggle completed status
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: { title?: string; completed?: boolean },
  ) {
    return this.todoService.update(id, body);
  }

  // DELETE /todos/:id -> Remove a task from DB
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.todoService.remove(id);
  }
}


3.4 Feature Module (src/todo/todo.module.ts)

Groups the schema, controller, and service together in one place.

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Todo, TodoSchema } from './todo.schema';
import { TodoController } from './todo.controller';
import { TodoService } from './todo.service';

@Module({
  // Register the Todo schema with Mongoose
  imports: [MongooseModule.forFeature([{ name: Todo.name, schema: TodoSchema }])],
  controllers: [TodoController], // Register REST endpoints
  providers: [TodoService],      // Register database service
})
export class TodoModule {}


4. Root App Files (src/)

4.1 App Module (src/app.module.ts)

Connects to MongoDB Atlas and imports TodoModule.

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { TodoModule } from './todo/todo.module';

@Module({
  imports: [
    // Load .env variables globally
    ConfigModule.forRoot({ isGlobal: true }),

    // Connect to MongoDB Atlas using MONGO_URI from .env
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGO_URI'),
      }),
    }),

    // Import our single-folder Todo feature module
    TodoModule,
  ],
})
export class AppModule {}


4.2 Entry Point (src/main.ts)

Starts the server and enables CORS so Next.js (localhost:3000) can call the API.

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Allow requests from the Next.js frontend
  app.enableCors({ origin: 'http://localhost:3000' });

  // Start server on port 4000
  await app.listen(process.env.PORT || 4000);
}
bootstrap();


5. Run the Backend

npm run start:dev


Server will run at http://localhost:4000/todos.