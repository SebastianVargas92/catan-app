import { Link, useParams } from "react-router-dom";
import type { Game } from "../types"

export const GameDetail = () => {
  const { id } = useParams();
  let games : Game[] = [
    {
      id:'1',
      type : 'CATAN',
      winnerId: 'player 1',
      tournamentId: '123',
      createdAt: '1212',
      updatedAt: '1231',
      players: []
    },
    {
      id:'2',
      type : 'CATAN',
      winnerId: 'player 2',
      tournamentId: '121',
      createdAt: '1212',
      updatedAt: '1231',
      players: []
    }
  ];

  let game = games.find( game => game.id == id);
  let gameFound;
  
  if (game) {
    gameFound =
    <Link to={`/gamePlayers/${game.id}`}> 
      <div>
        Game id: {game.id}
        <br />
        Game winner: {game.winnerId}
      </div>;
    </Link>
  } else {
    gameFound = <div>No game found</div>;
  }
  

  return (
    <>
      { gameFound }
    </>
  )
}
