export default async function Index() {
  // build failing due to static rendering from next
  // will be implemented in a seperate PR(WTF-7)
  // const client = new GameClient({
  //   hash: 'some-unique-hash',
  //   url: 'https://api.example.com/game-endpoint',
  // });

  // await client.authenticate();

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
