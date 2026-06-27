//Pending

order by avg > pts > wins.

if a player has less points and less games played, it can have less total pts, but more avg pts. it should above the other player
if players hae same avg pts, we set the rank based on pts, if same pts, wins define it.

drop avg rank from this rank list table 

add new ranking for promotions
when a tounament created, a promotion ranking will be created for that year.
when accesing the promotion record, you'll see the ranking for that year.

promotion ranking table, it will take all tournaments from the year, calculate the avg promotion, total pts, number of wins, order criteria as other table
add a special tab on the bottom for this, called promotions. This can be calculated on the fly, but it might take a lot, or it can be persisted. If calculated, maybe can be done once and cach the results, i think we are doing it with tournaments.

