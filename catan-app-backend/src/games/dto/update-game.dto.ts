import { IsArray, IsEnum, IsBoolean, IsInt, IsUUID, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { GameType } from '../enums/game-type.enum';

class UpdateGamePlayerInputDto {
  @IsUUID()
  id!: string;

  @IsInt()
  @Min(0)
  expansionPoints!: number;

  @IsBoolean()
  roadsWin!: boolean;

  @IsBoolean()
  knightsWin!: boolean;

  @IsInt()
  @Min(0)
  victoryCardPoints!: number;
}

export class UpdateGameDto {
  @IsEnum(GameType)
  type!: GameType;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateGamePlayerInputDto)
  players!: UpdateGamePlayerInputDto[];
}
