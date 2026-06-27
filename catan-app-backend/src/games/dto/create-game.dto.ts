import { IsArray, IsBoolean, IsEnum, IsInt, IsUUID, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { GameType } from '../enums/game-type.enum';
import { Column } from 'typeorm';

class GamePlayerInputDto {

  @IsUUID()
  userId: string;

  @IsInt()
  @Min(0)
  expansionPoints: number;

  @IsBoolean()
  roadsWin: boolean;

  @IsBoolean()
  knightsWin: boolean;

  @IsInt()
  @Min(0)
  victoryCardPoints: number;
}

export class CreateGameDto {

  @IsEnum(GameType)
  type: GameType;

  @IsUUID()
  tournamentId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GamePlayerInputDto)
  players: GamePlayerInputDto[];
}