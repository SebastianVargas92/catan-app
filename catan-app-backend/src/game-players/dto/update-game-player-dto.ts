import { IsBoolean, IsInt, Min } from 'class-validator';

export class UpdateGamePlayerDto {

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