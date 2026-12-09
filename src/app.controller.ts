import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getHello() {
    return {
      name: 'Ideal Teacher API',
      status: 'running',
      message: 'ProfeIdeal API running',
    };
  }
}
