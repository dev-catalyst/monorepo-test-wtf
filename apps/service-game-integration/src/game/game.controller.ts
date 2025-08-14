import { Controller, Get } from '@nestjs/common';

@Controller('games')
export class GameController {
  @Get()
  listGames() {
    return [];
  }
}
