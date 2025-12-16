import { GameClient } from '@wtfstudios/game-client';

export default async function Index() {
  const client = new GameClient({
    hash: 'some-unique-hash',
    url: 'https://api.example.com/game-endpoint',
  });

  await client.authenticate();

  /*
   * Replace the elements below with your own.
   *
   * Note: The corresponding styles are in the ./index.tailwind file.
   */
  return (
    <div>
      <div className="wrapper">
        <div className="container">Game Template Home Page</div>
      </div>
    </div>
  );
}
