# Changelog

## [1.2.0](https://github.com/wtfstudios1/wtf-monorepo/compare/v1.1.0...v1.2.0) (2026-02-12)


### 🚀 Features

* add session invalidation ([#127](https://github.com/wtfstudios1/wtf-monorepo/issues/127)) ([120ba4e](https://github.com/wtfstudios1/wtf-monorepo/commit/120ba4ec483a9927f55369fddb274842c0f6c6a7))
* added application suffix to container name ([#132](https://github.com/wtfstudios1/wtf-monorepo/issues/132)) ([d9724d7](https://github.com/wtfstudios1/wtf-monorepo/commit/d9724d72869691218f816424b12443db1eff2170))
* AggregatorAPIService added , GameRound mapper issues fixed ([#134](https://github.com/wtfstudios1/wtf-monorepo/issues/134)) ([979684a](https://github.com/wtfstudios1/wtf-monorepo/commit/979684ab822f98621be44d5e864a21a30c3ecce9))
* **app:** initialize web game project with basic structure and configurations ([#124](https://github.com/wtfstudios1/wtf-monorepo/issues/124)) ([48b418d](https://github.com/wtfstudios1/wtf-monorepo/commit/48b418dcfe1cf2c256bb54664e0b8a922c5a1802))
* **core:** PermissionBridge added ([#135](https://github.com/wtfstudios1/wtf-monorepo/issues/135)) ([6d27f6c](https://github.com/wtfstudios1/wtf-monorepo/commit/6d27f6c77cf7406fdab08b821bf742a5dc976741))
* **game-royal-flush:** implement GameWrapper component for game client integration ([f98da37](https://github.com/wtfstudios1/wtf-monorepo/commit/f98da3770768235dfff453d9b0e39dcfe2a77b16))
* implement loading screen and asset management for game ([#136](https://github.com/wtfstudios1/wtf-monorepo/issues/136)) ([ac30159](https://github.com/wtfstudios1/wtf-monorepo/commit/ac30159abae82b52a6beb6148ea09c49fc75b0f6))
* LiveLeague Cron Settle fixes ([#140](https://github.com/wtfstudios1/wtf-monorepo/issues/140)) WTF-142 ([3c1bb10](https://github.com/wtfstudios1/wtf-monorepo/commit/3c1bb10584a4a7b5ed130667cb9abd35ab27036f))
* migrate to sweeden ([#142](https://github.com/wtfstudios1/wtf-monorepo/issues/142)) ([8af9e23](https://github.com/wtfstudios1/wtf-monorepo/commit/8af9e23fc8047224b3ab73beba5f2dba5ccc8eb8))
* **session:** implement session expiration and timeout handling ([#126](https://github.com/wtfstudios1/wtf-monorepo/issues/126)) ([944d438](https://github.com/wtfstudios1/wtf-monorepo/commit/944d43889143db76b8c6665c7241c6eaaf12c636))
* **shutdown:** enhance shutdown guard and transaction handling ([#139](https://github.com/wtfstudios1/wtf-monorepo/issues/139)) WTF-128 ([3f2c671](https://github.com/wtfstudios1/wtf-monorepo/commit/3f2c671cb5b177657493854d32a410262ccb877a))
* **shutdown:** Implement shutdown state storage and Redis cache ([#128](https://github.com/wtfstudios1/wtf-monorepo/issues/128)) WTF-126 ([661f4d7](https://github.com/wtfstudios1/wtf-monorepo/commit/661f4d789e103e1892533d006fec518db9568823))
* **shutdown:** WTF-127 Create shutdown admin API endpoints ([#137](https://github.com/wtfstudios1/wtf-monorepo/issues/137)) ([4469649](https://github.com/wtfstudios1/wtf-monorepo/commit/44696491e8a562a3ef14b28cc648f4db7b28a054))


### 🐛 Bugfixes

* Fixed ECR url ([#144](https://github.com/wtfstudios1/wtf-monorepo/issues/144)) ([a95c7d3](https://github.com/wtfstudios1/wtf-monorepo/commit/a95c7d3843c327b4b2622503e131949c1fe78306))
* Moved Vercel deployment to end of pipeline ([#131](https://github.com/wtfstudios1/wtf-monorepo/issues/131)) ([a034bb5](https://github.com/wtfstudios1/wtf-monorepo/commit/a034bb54d22dcf4ef37740c8b94278b6c672e176))
* **shutdown:** integrate shutdown repository into db context and commands ([832dc9f](https://github.com/wtfstudios1/wtf-monorepo/commit/832dc9f32aa251692ea6c2e7f5f5aa95ca173c00))


### 🧰 Maintenance

* Pixi game template ([#133](https://github.com/wtfstudios1/wtf-monorepo/issues/133)) ([00898f0](https://github.com/wtfstudios1/wtf-monorepo/commit/00898f00b343d96a923e1fde8485b377dc542392))
* **webpack:** remove unnecessary configurations ([9f12301](https://github.com/wtfstudios1/wtf-monorepo/commit/9f12301a5a163eff8236cdbc97c142f9c697dabb))
* **webpack:** remove unnecessary configurations ([efb127c](https://github.com/wtfstudios1/wtf-monorepo/commit/efb127c8bc48e44693a12e38ac3946ba08a792ab))

## [1.1.0](https://github.com/wtfstudios1/wtf-monorepo/compare/v1.0.0...v1.1.0) (2026-01-27)


### 🚀 Features

* **balance:** add Balance component with polling and integrate into … ([#118](https://github.com/wtfstudios1/wtf-monorepo/issues/118)) ([4086f63](https://github.com/wtfstudios1/wtf-monorepo/commit/4086f63020620b9e99d67b72cbd97820f157f789))
* **bet:** introduce Bet component for handling bet placement and val… ([#119](https://github.com/wtfstudios1/wtf-monorepo/issues/119)) ([a771a98](https://github.com/wtfstudios1/wtf-monorepo/commit/a771a981435f4cf1f94f55663687cd30d35cff2a))
* **game-events:** implement BetEvent command and track event endpoint ([#121](https://github.com/wtfstudios1/wtf-monorepo/issues/121)) ([04b7f0e](https://github.com/wtfstudios1/wtf-monorepo/commit/04b7f0ec14e537d53c311a460a0d6e6fb65c0fe6))
* **game-round:** add getLatest method to retrieve the most recent ga… ([#104](https://github.com/wtfstudios1/wtf-monorepo/issues/104)) ([944bf93](https://github.com/wtfstudios1/wtf-monorepo/commit/944bf93255db5348a4a3a85e4d7096d9e55daec3))
* **game-ui:** implement game client components and theme provider setup ([#123](https://github.com/wtfstudios1/wtf-monorepo/issues/123)) ([4265139](https://github.com/wtfstudios1/wtf-monorepo/commit/42651398879edf5ec72cd5cd847208889272cd00))
* **game:** implement round states and views in GameWrapper component ([#116](https://github.com/wtfstudios1/wtf-monorepo/issues/116)) ([21406ee](https://github.com/wtfstudios1/wtf-monorepo/commit/21406ee6ff82fe4c2997a6d1e234e10c51275763))
* **metrics:** add Prometheus metrics module and interceptor for HTTP… ([#99](https://github.com/wtfstudios1/wtf-monorepo/issues/99)) ([b816f0c](https://github.com/wtfstudios1/wtf-monorepo/commit/b816f0ce6c2a6383af29f17633f7e292395055d8))
* **session:** implement session hash validation and context management ([#111](https://github.com/wtfstudios1/wtf-monorepo/issues/111)) ([8853eb0](https://github.com/wtfstudios1/wtf-monorepo/commit/8853eb087c21703eca90550b22cac4982b8ea4c5))
* **web game template:** update balance and round state from /play re… ([#97](https://github.com/wtfstudios1/wtf-monorepo/issues/97)) ([afe05ee](https://github.com/wtfstudios1/wtf-monorepo/commit/afe05ee5512770cbffd01cebb0d7d220a49ebeff))


### 🐛 Bugfixes

* **build:** correct Dockerfile path in build-stage.yaml ([674a7c1](https://github.com/wtfstudios1/wtf-monorepo/commit/674a7c178b740da3eaab21e3c5f7183815a8de32))
* **build:** update Vercel CLI installation command in build-stage.yaml ([08b02ff](https://github.com/wtfstudios1/wtf-monorepo/commit/08b02ff411b43743dd75eea3582e73de4fcb9b39))
* **chore:** Aggregator - response format ([#122](https://github.com/wtfstudios1/wtf-monorepo/issues/122)) ([3ae8c1b](https://github.com/wtfstudios1/wtf-monorepo/commit/3ae8c1b0fd5e6a7466f2a367608040f699f53c55))
* **ci:** reset Nx state before running commands in CI pipeline ([f6d216d](https://github.com/wtfstudios1/wtf-monorepo/commit/f6d216d141ac7749788ecb71393bf37c1e9e63da))
* **docker:** change NODE_ENV to local and update prisma commands order ([a17f96b](https://github.com/wtfstudios1/wtf-monorepo/commit/a17f96bf7bac60c84b7f02a78fb607c06e10571e))
* **metrics:** strip query parameters to prevent high cardinality in Prometheus metrics ([#109](https://github.com/wtfstudios1/wtf-monorepo/issues/109)) ([69fdc90](https://github.com/wtfstudios1/wtf-monorepo/commit/69fdc90436c1243ff438756025ff6471868affb1))
* **nx:** disable source code analysis in project graph configuration ([dd0c1ad](https://github.com/wtfstudios1/wtf-monorepo/commit/dd0c1ad3daef4e01c1d9b6dc6ccf3666d8b9f1e9))
* **nx:** disable TUI and update project graph configuration ([0a19fbb](https://github.com/wtfstudios1/wtf-monorepo/commit/0a19fbb75b4435388cc9b47bbf7d705288288a83))
* **user-query:** throw BadRequestException for missing user in get-legacy-user query ([972cfe0](https://github.com/wtfstudios1/wtf-monorepo/commit/972cfe07425742dee609260a335e34c64a7ed80c))


### 🧰 Maintenance

* **dependencies:** update @nx/eslint and related packages to version 22.3.3 ([0ad5ae7](https://github.com/wtfstudios1/wtf-monorepo/commit/0ad5ae756eb07e0cde12321c80a9f3e717db8001))
* **dependencies:** update baseline-browser-mapping to version 2.9.13 and adjust Nx commands to disable daemon ([29e9554](https://github.com/wtfstudios1/wtf-monorepo/commit/29e95544c550e15a0ddd40b514b678e9cd9df82a))
* **README:** update project overview and architecture details for RGS ([07e5d51](https://github.com/wtfstudios1/wtf-monorepo/commit/07e5d514d714edff71549b7166c474bee51e404a))

## 1.0.0 (2026-01-08)


### 🚀 Features

* add genric error page for launcher ([#48](https://github.com/wtfstudios1/wtf-monorepo/issues/48)) ([975362b](https://github.com/wtfstudios1/wtf-monorepo/commit/975362b6fe671fd410a6eefb9ef74cdfe911a2b4))
* **architecture:** add frontend architecture diagrams and shared client service documentation ([7167e54](https://github.com/wtfstudios1/wtf-monorepo/commit/7167e542de77d58226313fbc32be2af450ba4654))
* **balance:** add BalanceRequest and BalanceResponse interfaces ([e217356](https://github.com/wtfstudios1/wtf-monorepo/commit/e217356a8e53bd8f24f668c811c8293381f98003))
* **betting:** add session hash validation and update game round hand… ([#93](https://github.com/wtfstudios1/wtf-monorepo/issues/93)) ([d94fa8e](https://github.com/wtfstudios1/wtf-monorepo/commit/d94fa8e0a77b89a915815b50cebfb26e5de4ba1f))
* **chore:** authenticateLeague integrated , iframeEvent for LiveLeagues ([#77](https://github.com/wtfstudios1/wtf-monorepo/issues/77)) ([e88f917](https://github.com/wtfstudios1/wtf-monorepo/commit/e88f91722c9b6f692a38d82576621711839c8503))
* **chore:** commented iframeOrigin whitelist check for dev ([#78](https://github.com/wtfstudios1/wtf-monorepo/issues/78)) ([3738898](https://github.com/wtfstudios1/wtf-monorepo/commit/37388988ffc3a763c8824c24244a938f2dc08c61))
* **chore:** place bet api added ([#86](https://github.com/wtfstudios1/wtf-monorepo/issues/86)) ([0c84329](https://github.com/wtfstudios1/wtf-monorepo/commit/0c84329e1d140d7a2bd01af22dad372fb9a83fec))
* CI/CD ([#36](https://github.com/wtfstudios1/wtf-monorepo/issues/36)) ([51d0338](https://github.com/wtfstudios1/wtf-monorepo/commit/51d0338f1aef36aa84eadc8b14ea7a76101c1c8e))
* **ci:** add Vercel deployment steps and configuration ([328159f](https://github.com/wtfstudios1/wtf-monorepo/commit/328159f87f121668dd305f7c29532f3bebcc6d1f))
* **common:** add amount converter ([#87](https://github.com/wtfstudios1/wtf-monorepo/issues/87)) ([f3b3bf5](https://github.com/wtfstudios1/wtf-monorepo/commit/f3b3bf5a8f3c8d043ee6990be60db575c29f36e6))
* **configuration:** add encryption settings and aggregator API URL to values files ([4970010](https://github.com/wtfstudios1/wtf-monorepo/commit/497001064721f13085fd2b98e8ae8a1670b3979e))
* **database:** set up multi-database configuration and add Prisma client exports ([#24](https://github.com/wtfstudios1/wtf-monorepo/issues/24)) ([f364734](https://github.com/wtfstudios1/wtf-monorepo/commit/f3647344b10df11a1a151458d988b1abcabae305))
* **db-client:** add DatabaseClient module and health indicator for database connectivity ([e79948b](https://github.com/wtfstudios1/wtf-monorepo/commit/e79948bc14ec40aade09df6b1668e503aaf742c0))
* **db:** add TransactionContext to db-client module for improved transaction management ([4edc69c](https://github.com/wtfstudios1/wtf-monorepo/commit/4edc69cb66ac5f4ee3b9260d1d7f42aa4ec2ad3b))
* **db:** implement transaction management with Prisma and enhance repository structure ([9520fe1](https://github.com/wtfstudios1/wtf-monorepo/commit/9520fe17d1448b2e77dfc5aca98117a14e7368a2))
* **deployment:** add Sentry authentication token to build environment ([40b2282](https://github.com/wtfstudios1/wtf-monorepo/commit/40b2282321d29261cca4e4eb7c6224f9fb94bc7d))
* **deployment:** update Vercel build and deploy commands for web-game-integration ([82f1061](https://github.com/wtfstudios1/wtf-monorepo/commit/82f1061cb1b73003c6e107bb512e1179af22561c))
* **deployment:** update Vercel build and deploy commands for web-game-integration ([3768897](https://github.com/wtfstudios1/wtf-monorepo/commit/3768897cc63aaa3c822a9923ffe1ebd0cd3fd6d9))
* **docker:** add Prisma migration service and update Dockerfile for generation ([653b8b4](https://github.com/wtfstudios1/wtf-monorepo/commit/653b8b4b8d11e8b5e186c40f58e53f0fbfd245f7))
* **env:** add new game URLs and configuration options ([0a1465a](https://github.com/wtfstudios1/wtf-monorepo/commit/0a1465a0e1b4bfee6cfaea25c79c089ca04b5475))
* **errors:** enhance error handling with specific codes for game ses… ([#13](https://github.com/wtfstudios1/wtf-monorepo/issues/13)) ([8b60b3e](https://github.com/wtfstudios1/wtf-monorepo/commit/8b60b3eada748a5afb9c2fc188f6c05333cc9c84))
* **game integration:** add get balance service and endpoint ([#45](https://github.com/wtfstudios1/wtf-monorepo/issues/45)) ([d53c2fd](https://github.com/wtfstudios1/wtf-monorepo/commit/d53c2fdab9417e1d67676f1208718db24c74bbc5))
* GAME_INTEGRATION_URL with internal cluster URI ([#42](https://github.com/wtfstudios1/wtf-monorepo/issues/42)) ([b73efb5](https://github.com/wtfstudios1/wtf-monorepo/commit/b73efb5974350aaf868d59de1bdd4158ba32c7e9))
* **game-client:** authenticate session from rgs api ([#80](https://github.com/wtfstudios1/wtf-monorepo/issues/80)) ([37feea5](https://github.com/wtfstudios1/wtf-monorepo/commit/37feea50be6ad31038c5223254216e53d214688d))
* **game-common:** initial setup, add NetworkStatus component and use… WTF-46 ([#76](https://github.com/wtfstudios1/wtf-monorepo/issues/76)) ([c2c3acd](https://github.com/wtfstudios1/wtf-monorepo/commit/c2c3acd6d13aa41374ed71eb34da1778bb0a646e))
* **game-launcher-logic:** Add full implementation of Game Launcher ([#26](https://github.com/wtfstudios1/wtf-monorepo/issues/26)) ([5c6bdfb](https://github.com/wtfstudios1/wtf-monorepo/commit/5c6bdfb55b926dcf20b93e2bd3cbdeec8d9e9da6))
* **game-launcher-ui:** Add Game Launcher to launch mini-games and live leagues via an iframe ([#25](https://github.com/wtfstudios1/wtf-monorepo/issues/25)) ([2f886b3](https://github.com/wtfstudios1/wtf-monorepo/commit/2f886b3899cf6737199fdacc47845b639e67c783))
* **game-template:** implement state management WTF-7 ([#89](https://github.com/wtfstudios1/wtf-monorepo/issues/89)) ([80f5581](https://github.com/wtfstudios1/wtf-monorepo/commit/80f5581bb85b8a513ff23a1635c2d50e99ae810c))
* **games:** implement game controller ([#2](https://github.com/wtfstudios1/wtf-monorepo/issues/2)) ([7abe519](https://github.com/wtfstudios1/wtf-monorepo/commit/7abe519cd23d405abe44ec1f789be27782d6919e))
* **games:** implement pagination for game listing and add GameController ([19fd9ae](https://github.com/wtfstudios1/wtf-monorepo/commit/19fd9aee9f85b70be06aa0f488773315d45498a4))
* **games:** refactor Game entity constructor to use object destructu… ([#12](https://github.com/wtfstudios1/wtf-monorepo/issues/12)) ([b5ba38d](https://github.com/wtfstudios1/wtf-monorepo/commit/b5ba38d4e879b576eb5c06ca2f130e398b762ebd))
* **games:** update game session initialization URL and improve test structure ([ef369eb](https://github.com/wtfstudios1/wtf-monorepo/commit/ef369eb101bdb6c1f829c2b081152668939af5b0))
* **games:** update userId to playerId for consistency and add game m… ([#44](https://github.com/wtfstudios1/wtf-monorepo/issues/44)) ([2087223](https://github.com/wtfstudios1/wtf-monorepo/commit/20872231418a98ba51412a8d859cb24ff497155b))
* **health:** add health check controller and integrate health indicators ([#17](https://github.com/wtfstudios1/wtf-monorepo/issues/17)) ([43c6186](https://github.com/wtfstudios1/wtf-monorepo/commit/43c61869e4720214819b3243741de3cf917133ee))
* **http-webhook:** enhance error handling and add unit tests for webhook service ([8c302a5](https://github.com/wtfstudios1/wtf-monorepo/commit/8c302a50bd0fa63069b67baaa073783a0be76e1f))
* **http-webhook:** enhance error logging and response structure in global exception filter ([b3f4033](https://github.com/wtfstudios1/wtf-monorepo/commit/b3f4033dd5d82edfb4b1134bbcec4d82985f5d07))
* **http-webhook:** improve error handling by logging response details in webhook calls ([3fc0a38](https://github.com/wtfstudios1/wtf-monorepo/commit/3fc0a382ab9ff0f45a596308783c2f0c68069a20))
* **http-webhook:** improve error handling by logging response details in webhook calls ([e62cfc9](https://github.com/wtfstudios1/wtf-monorepo/commit/e62cfc9772854d336147c77a1643bf295d858c9c))
* **http-webhook:** remove payload from headers in webhook service ([5315658](https://github.com/wtfstudios1/wtf-monorepo/commit/5315658e04c885b6da97e250402bb20639c0cc84))
* **http-webhook:** update merchant parameter type and modify error handling response ([3bc07af](https://github.com/wtfstudios1/wtf-monorepo/commit/3bc07af6e9129f1a1d8be66070bd1c3b92b596bc))
* **http-webhook:** update payload handling to include merchant-specific headers in signature generation ([2939961](https://github.com/wtfstudios1/wtf-monorepo/commit/293996151d172a8476d8a79c9b34594a9704d89a))
* **launcher:** update API prefix and add GAME_LAUNCHER_API environment variable ([#53](https://github.com/wtfstudios1/wtf-monorepo/issues/53)) ([5c2bfa0](https://github.com/wtfstudios1/wtf-monorepo/commit/5c2bfa079ecdaf3e93a2aa96c71417c2c2f23952))
* **league-iframe-event:** added success/error event for league bet ([#59](https://github.com/wtfstudios1/wtf-monorepo/issues/59)) ([b6568eb](https://github.com/wtfstudios1/wtf-monorepo/commit/b6568eb8b5acdd13a9555ce26b52aa27fbb3fcce))
* **leagues:** get balance query for launcher ([#60](https://github.com/wtfstudios1/wtf-monorepo/issues/60)) ([6fbb825](https://github.com/wtfstudios1/wtf-monorepo/commit/6fbb825b70eb7f092a1989de1d0f37f638f12773))
* **live-league:** add logging for game integration service errors ([ebd9de8](https://github.com/wtfstudios1/wtf-monorepo/commit/ebd9de8bdebc2d8e04e4204c09d19cfe7e7a2680))
* **live-league:** implement OnModuleInit for LiveLeagueSettleCronService ([c0ec277](https://github.com/wtfstudios1/wtf-monorepo/commit/c0ec2778aa6f6285fe396dae15596c019fb3d79d))
* **logging:** skip logging for health check endpoint ([5759c5c](https://github.com/wtfstudios1/wtf-monorepo/commit/5759c5c9545c3ed7818a0c5e2665685fdb85df03))
* **merchant:** add Sentry error tracking for invalid merchant signature ([6887b86](https://github.com/wtfstudios1/wtf-monorepo/commit/6887b864636dd7b94e65bb60457d53da2081334a))
* **merchant:** add Sentry error tracking for invalid merchant signature ([76b9b13](https://github.com/wtfstudios1/wtf-monorepo/commit/76b9b1311af6f1beaba985af89e302ea312146f1))
* **migration:** add Elantil WTF merchant to the merchants table ([0334de7](https://github.com/wtfstudios1/wtf-monorepo/commit/0334de7deb3d471c581fa4664f04642aad1c3f27))
* new staging deployment ([#92](https://github.com/wtfstudios1/wtf-monorepo/issues/92)) ([f61326d](https://github.com/wtfstudios1/wtf-monorepo/commit/f61326dc03cfc8b422be73ff7cab9f700c242c8e))
* **prize-pool:** update prisma schema and related commands and queries ([#46](https://github.com/wtfstudios1/wtf-monorepo/issues/46)) ([be1dac7](https://github.com/wtfstudios1/wtf-monorepo/commit/be1dac78c4736c893bfc944cb771c8d4b933a0a8))
* **rgs:** add first demo game using rgs-client lib ([#74](https://github.com/wtfstudios1/wtf-monorepo/issues/74)) ([cbc73e8](https://github.com/wtfstudios1/wtf-monorepo/commit/cbc73e88d4963ae94d78b1dc0aa308a2602077a0))
* **sentry:** add environment configuration for Sentry initialization ([c1008a0](https://github.com/wtfstudios1/wtf-monorepo/commit/c1008a04385590694bb92cf2efa4a0f12bdaca42))
* **sentry:** integrate Sentry for error tracking and performance mon… ([#43](https://github.com/wtfstudios1/wtf-monorepo/issues/43)) ([48adc12](https://github.com/wtfstudios1/wtf-monorepo/commit/48adc125a332fcaf83a2820ae9e2414a12ba973a))
* **service-game-gateway:** set up initial service structure ([#66](https://github.com/wtfstudios1/wtf-monorepo/issues/66)) ([0879fa1](https://github.com/wtfstudios1/wtf-monorepo/commit/0879fa18ad710fc323270a112329e83fc27a8a0f))
* **service-game-master:** Minimalist game workflow ([#28](https://github.com/wtfstudios1/wtf-monorepo/issues/28)) ([94be66b](https://github.com/wtfstudios1/wtf-monorepo/commit/94be66b3d066ea6807027f5987e506b3e9b20575))
* **service-league-management:** implement core service structure ([#14](https://github.com/wtfstudios1/wtf-monorepo/issues/14)) ([95802d0](https://github.com/wtfstudios1/wtf-monorepo/commit/95802d0e6440287ec71bf6137097890ecfd99efb))
* **service-rename:** rename service-game-integration to service-game… ([#68](https://github.com/wtfstudios1/wtf-monorepo/issues/68)) ([0b5739d](https://github.com/wtfstudios1/wtf-monorepo/commit/0b5739da1128516b9de81069121eec54c7cc1327))
* **service:** implement error handling system with explicit codes ([#6](https://github.com/wtfstudios1/wtf-monorepo/issues/6)) ([7752382](https://github.com/wtfstudios1/wtf-monorepo/commit/77523828754e21d8cf9d33ec98fb685368ea2d4b))
* **shared:** create shared library with logging, security, and utility services ([4660c73](https://github.com/wtfstudios1/wtf-monorepo/commit/4660c73809ea065b7161b1632759e5dc1f4f4912))
* **shared:** implement command and query interfaces, add shutdown and event handling services ([fdaadf2](https://github.com/wtfstudios1/wtf-monorepo/commit/fdaadf24fa5d38d5b6f8b1642ef929e32320494b))
* **shutdown:** add shutdown service and enable shutdown hooks in the application ([17030e2](https://github.com/wtfstudios1/wtf-monorepo/commit/17030e20a062a307cc7873cb4ea65cb51d1d60cc))
* **tests:** enhance game API tests and update configurations ([dec0949](https://github.com/wtfstudios1/wtf-monorepo/commit/dec09498cfcbc4468df4e1275da98f6b0dbc518e))
* **tests:** implement fake aggregator server and API for E2E testing ([#98](https://github.com/wtfstudios1/wtf-monorepo/issues/98)) ([92b7e1f](https://github.com/wtfstudios1/wtf-monorepo/commit/92b7e1f9d5197c10ca2100042635392e65a9d561))
* **transaction:** implement demo game balance calculation and update transaction handling ([#49](https://github.com/wtfstudios1/wtf-monorepo/issues/49)) ([baaba34](https://github.com/wtfstudios1/wtf-monorepo/commit/baaba3479e26f6e59fa9c337ad40be87f7ccb149))
* **transaction:** implement error handling for transaction requests and add fake merchant server for E2E testing ([#52](https://github.com/wtfstudios1/wtf-monorepo/issues/52)) ([4b854a4](https://github.com/wtfstudios1/wtf-monorepo/commit/4b854a48eaa2bc3ac0bfbd852b481790a26785d0))
* **transaction:** implement transaction commands and update related … ([#18](https://github.com/wtfstudios1/wtf-monorepo/issues/18)) ([fa2e896](https://github.com/wtfstudios1/wtf-monorepo/commit/fa2e8964dc01740c12fca53f5b51eb5944740d88))
* **transactions:** implement transaction handling with Kafka integra… ([#7](https://github.com/wtfstudios1/wtf-monorepo/issues/7)) ([0261a80](https://github.com/wtfstudios1/wtf-monorepo/commit/0261a809486e6964999cea19d36d4806eb3a4be6))
* **transaction:** update error handling to use InternalServerException and add headers to the logs ([cb7cc79](https://github.com/wtfstudios1/wtf-monorepo/commit/cb7cc7946f87103acd7646ab850ec99e0b6958f4))
* Try to build images ([d077625](https://github.com/wtfstudios1/wtf-monorepo/commit/d077625db1e9b2b643ba5e3ca47bac7398001a7a))
* Try to build images ([cdb94a9](https://github.com/wtfstudios1/wtf-monorepo/commit/cdb94a91f729aab7186454f41f7fd40a3b184a28))
* Try to build images ([a25a4ce](https://github.com/wtfstudios1/wtf-monorepo/commit/a25a4ceacf535845d5a9d604ed4b82623e1e5752))
* Try to build images ([13bafdc](https://github.com/wtfstudios1/wtf-monorepo/commit/13bafdce8b2d6184688c4fd69c711b3f4e560fc5))
* Try to build images ([8437261](https://github.com/wtfstudios1/wtf-monorepo/commit/84372619f5b1b0dd28c3037ee684e51cec1ae628))
* Try to build images ([0cee97c](https://github.com/wtfstudios1/wtf-monorepo/commit/0cee97c7132205e51b00c97b6d936d62a159ab0d))
* Try to build images ([#39](https://github.com/wtfstudios1/wtf-monorepo/issues/39)) ([b70fd1e](https://github.com/wtfstudios1/wtf-monorepo/commit/b70fd1e27d6e46dfe3b15d1b6a57dd070ea2dc2d))
* Try to build images ([#40](https://github.com/wtfstudios1/wtf-monorepo/issues/40)) ([0d9b97b](https://github.com/wtfstudios1/wtf-monorepo/commit/0d9b97ba7c968a0d2735db807650868fb89820ec))
* Try to deploy ([6cda27c](https://github.com/wtfstudios1/wtf-monorepo/commit/6cda27c1ba404ebbbba505de55da53fb06f8c9cf))
* Try to deploy ([7a8561e](https://github.com/wtfstudios1/wtf-monorepo/commit/7a8561e4280f0b115607462cb9fecd2b52315b81))
* Try to deploy ([4296190](https://github.com/wtfstudios1/wtf-monorepo/commit/429619078a39f9202f1097f76ebd4c337e36d5eb))
* Try to deploy ([ab4397e](https://github.com/wtfstudios1/wtf-monorepo/commit/ab4397eff2cd21e6d35c5d501f14096393831ebe))
* Trying to deploy ([4e9a407](https://github.com/wtfstudios1/wtf-monorepo/commit/4e9a407d692b2e727acde34ade6a41e3d48019ef))
* **user:** user api added for league management ([#70](https://github.com/wtfstudios1/wtf-monorepo/issues/70)) ([187da63](https://github.com/wtfstudios1/wtf-monorepo/commit/187da63550bb73d63f7fafc94ec4069709abe98a))
* **wallet:** implement end round endpoint for game session completion ([#84](https://github.com/wtfstudios1/wtf-monorepo/issues/84)) ([6a26a38](https://github.com/wtfstudios1/wtf-monorepo/commit/6a26a3835bd77e998e2f8b288779f0ec25579583))
* **wallet:** implement get balance endpoint for player session ([#91](https://github.com/wtfstudios1/wtf-monorepo/issues/91)) ([a39f2b6](https://github.com/wtfstudios1/wtf-monorepo/commit/a39f2b66c0f381b4ade3b2e133fc005259dd43c2))
* **wallet:** implement play endpoint for placing bets with balance h… ([#83](https://github.com/wtfstudios1/wtf-monorepo/issues/83)) ([1abae93](https://github.com/wtfstudios1/wtf-monorepo/commit/1abae9317867ff8cfd6a370c2848699bf1ce9572))
* **web integration:** launcher header and balance integration ([#61](https://github.com/wtfstudios1/wtf-monorepo/issues/61)) ([db5fa0a](https://github.com/wtfstudios1/wtf-monorepo/commit/db5fa0a9917f80b8d0922a19e75cafc509b06e81))


### 🐛 Bugfixes

* **ci:** update Vercel build and deploy commands to target stage environment ([822f23e](https://github.com/wtfstudios1/wtf-monorepo/commit/822f23e8fe1117fff6329026c6fee1fc7fe23560))
* **ci:** update Vercel deployment configuration to use vars instead of secrets ([8f2af00](https://github.com/wtfstudios1/wtf-monorepo/commit/8f2af005f31b8569aa46310db74210ba8de78bae))
* **configuration:** correct service name for game gateway in values.yaml ([239b0c7](https://github.com/wtfstudios1/wtf-monorepo/commit/239b0c7ef658ad6ce76fdb53afc5247d23818280))
* **configuration:** update encryption key and IV in stage.values.yaml ([95bb8f3](https://github.com/wtfstudios1/wtf-monorepo/commit/95bb8f375162b1a30d7e5e7b8ec7c2ae9dc000b9))
* **deployment:** correct output directory path for web-game-integration ([6c234c5](https://github.com/wtfstudios1/wtf-monorepo/commit/6c234c55b48923b6e481bf894574626bafef1b0e))
* **deployment:** disable standalone output option in Next.js configuration ([bb871aa](https://github.com/wtfstudios1/wtf-monorepo/commit/bb871aab90b93364515b195306c0a0b9f2f1e46c))
* **deployment:** remove output directory path for web-game-integration ([bf4b888](https://github.com/wtfstudios1/wtf-monorepo/commit/bf4b888f17d23539645a832f04c14dda905bfb21))
* double injection of league-management prefix from env and API_ROUTE ([#63](https://github.com/wtfstudios1/wtf-monorepo/issues/63)) ([b377af7](https://github.com/wtfstudios1/wtf-monorepo/commit/b377af79cfd0a667b9291285f2ee37f61d4f8cbb))
* Fixed gateway TCP port ([85f45bd](https://github.com/wtfstudios1/wtf-monorepo/commit/85f45bd6fe459681829092ec74d7eb3ee669daee))
* Fixed image name in helm chart ([84cfe32](https://github.com/wtfstudios1/wtf-monorepo/commit/84cfe32c6750d0f351205f8bb1a233e02efd52ad))
* Fixing build stage ([f708fea](https://github.com/wtfstudios1/wtf-monorepo/commit/f708feacaf7f7ed9e9ca78e206a84cd3ef16c13f))
* **game-launcher-blocked-origin:** Add a workaround to allow iFrame m… ([#58](https://github.com/wtfstudios1/wtf-monorepo/issues/58)) ([f959b7d](https://github.com/wtfstudios1/wtf-monorepo/commit/f959b7d04984972b2a5b4ca51b8d55bd766f1aad))
* **global-exception:** log exception message instead of stack trace ([98fc23e](https://github.com/wtfstudios1/wtf-monorepo/commit/98fc23e0de6d3bdd798802b5027888209d397ec6))
* Helm stage values ([#38](https://github.com/wtfstudios1/wtf-monorepo/issues/38)) ([b16fcf5](https://github.com/wtfstudios1/wtf-monorepo/commit/b16fcf562b79b5bdb365b75b60a6a15f5059cc8e))
* **helpers:** update GAME_INTEGRATION_URL to use secure endpoint ([8a24a2f](https://github.com/wtfstudios1/wtf-monorepo/commit/8a24a2f0b48ef8966d20b85967d37ec7cf813b03))
* Ingress group ([ef8bdfc](https://github.com/wtfstudios1/wtf-monorepo/commit/ef8bdfca0e23d0a5d84e0e1441553e7db709a96b))
* **league management:** balance request unable to reach integration service ([#67](https://github.com/wtfstudios1/wtf-monorepo/issues/67)) ([7cabbae](https://github.com/wtfstudios1/wtf-monorepo/commit/7cabbae2eeb8b3fd45349ece08990e4e38b9ac1f))
* **package:** update prisma:migrate:deploy command to remove game-gateway schema ([a338ec1](https://github.com/wtfstudios1/wtf-monorepo/commit/a338ec1e6d16410ebf8ab18e6022fac2f4b941d5))
* **query:** update parameter names to use snake_case format ([c7b2460](https://github.com/wtfstudios1/wtf-monorepo/commit/c7b2460bece00451934caed1944950866f308b27))
* **sentry:** update DSN for Sentry configuration in edge and server files ([#71](https://github.com/wtfstudios1/wtf-monorepo/issues/71)) ([8118aac](https://github.com/wtfstudios1/wtf-monorepo/commit/8118aac1dbc048b3659b16ec9c0ff528d2571d6e))
* **sonar:** update exclusions to include e2e tests in sonar-project.properties ([4068835](https://github.com/wtfstudios1/wtf-monorepo/commit/406883522826a2d1576c66502f3045d926eb8002))


### 💅🏼 Test

* **api:** enhance pagination defaults and add merchant authenticatio… ([#21](https://github.com/wtfstudios1/wtf-monorepo/issues/21)) ([7e5bac2](https://github.com/wtfstudios1/wtf-monorepo/commit/7e5bac2d47590de09fe05379eef6ce1e0de367d1))
* **games:** enhance game session initialization with merchant valida… ([#22](https://github.com/wtfstudios1/wtf-monorepo/issues/22)) ([5a8e37e](https://github.com/wtfstudios1/wtf-monorepo/commit/5a8e37e0ea2de9168cacb713310c6e9d9eae613d))


### 🧰 Maintenance

* **app:** comment out unused module imports ([75129d2](https://github.com/wtfstudios1/wtf-monorepo/commit/75129d2021b5605e724dac17b3d3b1c574146341))
* **ci:** rename deploy-to-stage.yaml to build-stage.yaml for clarity ([f55cc08](https://github.com/wtfstudios1/wtf-monorepo/commit/f55cc0877f5305e622c887fb8dbfeead980f461b))
* **ci:** rename workflow names for clarity ([7efc319](https://github.com/wtfstudios1/wtf-monorepo/commit/7efc319ab8739b776cdb586008b9255a69b5e1d5))
* **ci:** rename workflow names for clarity ([694e208](https://github.com/wtfstudios1/wtf-monorepo/commit/694e208b045eacf054ea6b723e32363001bb6197))
* **dependencies:** update next.js and [@sentry](https://github.com/sentry) packages to latest versions ([6774bcf](https://github.com/wtfstudios1/wtf-monorepo/commit/6774bcf4ad3232983923781650a2c5653c6ac56e))
* **dependencies:** update next.js to version 16.1.0-canary.19 ([179f385](https://github.com/wtfstudios1/wtf-monorepo/commit/179f3857e5b810f641c2ccaf8cb9597b8961baf7))
* **dependencies:** update package versions in package.json ([1f4c2ac](https://github.com/wtfstudios1/wtf-monorepo/commit/1f4c2aca475c7d661010e08cd3f8b787cc1013be))
* **deployment:** remove function configuration for web-game-integration ([b93854d](https://github.com/wtfstudios1/wtf-monorepo/commit/b93854dd232a58ae4ceb6bc0f6e647b3de5f8356))
* **deps:** update chokidar and readdirp to latest versions ([01ab434](https://github.com/wtfstudios1/wtf-monorepo/commit/01ab434e6ad59c4746a8d8bb681d20f2fbc8b896))
* **deps:** update chokidar and readdirp versions in package-lock.json ([0d7cbf1](https://github.com/wtfstudios1/wtf-monorepo/commit/0d7cbf1512debcaa6b66aae800ee4fd4f95d8be9))
* **deps:** update dependencies to latest compatible versions ([357acf8](https://github.com/wtfstudios1/wtf-monorepo/commit/357acf8400848417a7ac1325aaa6aba6a64e27d7))
* game launcher api fix ([#54](https://github.com/wtfstudios1/wtf-monorepo/issues/54)) ([0d921f6](https://github.com/wtfstudios1/wtf-monorepo/commit/0d921f63ff5ea4bcd776b416ae004650d1be6b57))
* **gitignore:** add Prisma generated client files to .gitignore ([#27](https://github.com/wtfstudios1/wtf-monorepo/issues/27)) ([5ab4e67](https://github.com/wtfstudios1/wtf-monorepo/commit/5ab4e6788973ee4c0c0a35f7513348e33328db55))
* **init:** set up initial Next.js application with basic structure and API endpoint ([446ec90](https://github.com/wtfstudios1/wtf-monorepo/commit/446ec907d58c8a63e7bda45f6f49d8215730f7fb))
* **nest:** implement initial NestJS application structure with basic API endpoint ([b012214](https://github.com/wtfstudios1/wtf-monorepo/commit/b0122145026cf8cb4bbdb3e8dddecc520ce76f42))
* Production deployment ([#94](https://github.com/wtfstudios1/wtf-monorepo/issues/94)) ([792fc1f](https://github.com/wtfstudios1/wtf-monorepo/commit/792fc1f62325d352c6f11c1486c0802c5f25fffd))
* **rebase:** rebase into main ([a0f3f1b](https://github.com/wtfstudios1/wtf-monorepo/commit/a0f3f1b2aa94cfd69bd4e3bab23853bd8b160a83))
* **tests:** add concurrency settings to GitHub Actions workflow ([2eaed0c](https://github.com/wtfstudios1/wtf-monorepo/commit/2eaed0cdb67ccbab551b780bea1706bc2a0fa754))
* **tests:** add concurrency settings to GitHub Actions workflow ([4360352](https://github.com/wtfstudios1/wtf-monorepo/commit/43603522c67a64f6a72bd7bf86558dfef81eb15a))
* **tests:** comment out query execution test in db-client.spec.ts ([27ae474](https://github.com/wtfstudios1/wtf-monorepo/commit/27ae474103b7825162162bf5cbd96ea2ae24fc4e))
* **tests:** update test commands to use 'nx affected' for improved CI efficiency ([bfbc0aa](https://github.com/wtfstudios1/wtf-monorepo/commit/bfbc0aad21fdf66f1ccb4078812bc658ab9584e7))
* **tests:** update test commands to use 'nx affected' for improved CI efficiency ([263f3ad](https://github.com/wtfstudios1/wtf-monorepo/commit/263f3ad6e75a326bb006a8d86c68b85181b365bc))
* update service configurations and environment variables for development setup ([1780e21](https://github.com/wtfstudios1/wtf-monorepo/commit/1780e21fb091f578dd5a331aad5f5dd2cd1bf6b9))
