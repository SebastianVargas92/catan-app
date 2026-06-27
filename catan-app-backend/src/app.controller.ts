// app.controller.ts
import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller()
export class AppController {
  constructor(private dataSource: DataSource) {}

  @Get('test-db')
  async testDb() {
    const result = await this.dataSource.query('SELECT NOW()');
    return { now: result[0].now };
  }
}
