import { useParams } from "react-router-dom";
import type { GamePlayer } from "../Types";


export const GamePlayerDetail = () => {
  const { id } = useParams();
  let gamePlayers : GamePlayer[] = [{
    id: '12',
    user: {
      id: '12',
      name: 'snow'
    },
    totalPoints: 8,
    finalRank: 123,
    roadsWin: true,
    knightsWin: true,
    victoryCardPoints: 2,
    expansionPoints: 2,
    game: 2
  }]

  let game = gamePlayers.find( gamePlayer => gamePlayer.game.toString() == id);
  let gameFound;
  
  if (game) {
    gameFound =
    <div>
      Game id: {game.id}
      <br />
      Game winner: {game.totalPoints}
    </div>;
  } else {
    gameFound = <div>No stats found</div>;
  }

  return (
    <>
      { gameFound }
    </>
  )
}
