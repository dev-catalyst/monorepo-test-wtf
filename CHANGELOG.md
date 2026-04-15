# Changelog

## [1.7.2](https://github.com/wtfstudios1/wtf-monorepo/compare/v1.7.1...v1.7.2) (2026-04-15)


### 🚀 Features

* **WTF-236:** add dummy risk level and update autoplay animation: ([#250](https://github.com/wtfstudios1/wtf-monorepo/issues/250)) ([9513b33](https://github.com/wtfstudios1/wtf-monorepo/commit/9513b33953b6094f4693936807933730e51e8e46))


### 🐛 Bugfixes

* adding new splash effect ([#269](https://github.com/wtfstudios1/wtf-monorepo/issues/269)) ([e57b836](https://github.com/wtfstudios1/wtf-monorepo/commit/e57b836f6826335818318defa45b452379121796))


### 🧰 Maintenance

* release 1.7.2 ([7716d54](https://github.com/wtfstudios1/wtf-monorepo/commit/7716d544b8376fd42ed9385543f8a716afbdb631))

## [1.7.1](https://github.com/wtfstudios1/wtf-monorepo/compare/v1.7.0...v1.7.1) (2026-04-14)


### 🐛 Bugfixes

* **migration:** drop RaffleTicket table and create raffle_tickets table with indexes ([6351c74](https://github.com/wtfstudios1/wtf-monorepo/commit/6351c7441885335339ef5540ab7df2e5d7441d4d))
* **sentry:** capture swallowed errors and skip client 4xx noise NOTICKET ([#262](https://github.com/wtfstudios1/wtf-monorepo/issues/262)) ([e021f03](https://github.com/wtfstudios1/wtf-monorepo/commit/e021f031fe0bcb423fc0457ea1f9afa621ed838e))

## [1.7.0](https://github.com/wtfstudios1/wtf-monorepo/compare/v1.6.0...v1.7.0) (2026-04-14)


### 🚀 Features

* **games:** add Ladyboy game entry and update configuration URLs ([e3de56d](https://github.com/wtfstudios1/wtf-monorepo/commit/e3de56d97805e8d996102d252b68525862b6e641))
* **migrate-stg:** Implement Zustand store with round lifecycle WTF-208 ([#257](https://github.com/wtfstudios1/wtf-monorepo/issues/257)) ([5141a9a](https://github.com/wtfstudios1/wtf-monorepo/commit/5141a9a27bcedc2868fff15788b6c1ac92db3f98))
* **migrate-wtc:** Implement Zustand store replacing 5 legacy custom stores WTF-223 ([#252](https://github.com/wtfstudios1/wtf-monorepo/issues/252)) ([72b1262](https://github.com/wtfstudios1/wtf-monorepo/commit/72b12629d0ed036bd4171295449ee34a474f5810))
* **migrate-wtc:** Scaffold web-game-what-the-cluck project in monorepo WTF-222 ([#251](https://github.com/wtfstudios1/wtf-monorepo/issues/251)) ([1fb9dfb](https://github.com/wtfstudios1/wtf-monorepo/commit/1fb9dfb463a2b7757bf9e0d855b99d60c812c64e))
* **raffle:** smartico intgeration in raffle WTF-197 ([#230](https://github.com/wtfstudios1/wtf-monorepo/issues/230)) ([0cb94c9](https://github.com/wtfstudios1/wtf-monorepo/commit/0cb94c97ae32a6860aad59ab76ea507b6f982b3e))
* stg migration init ([#256](https://github.com/wtfstudios1/wtf-monorepo/issues/256)) ([24ed756](https://github.com/wtfstudios1/wtf-monorepo/commit/24ed756d1c50e85676a3698312d4e6dea4f1eb1e))
* **WTF-200:** add ladyboy animations ([#243](https://github.com/wtfstudios1/wtf-monorepo/issues/243)) ([8845a33](https://github.com/wtfstudios1/wtf-monorepo/commit/8845a336dcf74e448f80bbc5bcc7b57ae72188b6))
* **WTF-202:** correct level change flow in Royal Flush when reversing levels ([#249](https://github.com/wtfstudios1/wtf-monorepo/issues/249)) ([2117ef6](https://github.com/wtfstudios1/wtf-monorepo/commit/2117ef6774b1bc6f3dddd4f40a3e838e48c77878))


### 🐛 Bugfixes

* **aggregator:** move refund webhook out of Prisma transaction NOTICKET ([#246](https://github.com/wtfstudios1/wtf-monorepo/issues/246)) ([08252be](https://github.com/wtfstudios1/wtf-monorepo/commit/08252be0f5585b91d496c03553e12d2ec708538f))
* **gateway:** invalidate session cache by session id NOTICKET ([#248](https://github.com/wtfstudios1/wtf-monorepo/issues/248)) ([62d156a](https://github.com/wtfstudios1/wtf-monorepo/commit/62d156ac95c7116ac73333e828c3f09256d04f09))
* **launcher:** header data removed ([#245](https://github.com/wtfstudios1/wtf-monorepo/issues/245)) ([963eab8](https://github.com/wtfstudios1/wtf-monorepo/commit/963eab8124ac4ff85cb9dd9e6245ed241d484174))


### 🧰 Maintenance

* **docs:** migrate 'split-the-g' and 'what-the-cluck' games to Nx monorepo with full rewrites ([bf41904](https://github.com/wtfstudios1/wtf-monorepo/commit/bf419044a58a235d9cbdec778d4074f43da37191))

## [1.6.0](https://github.com/wtfstudios1/wtf-monorepo/compare/v1.5.0...v1.6.0) (2026-04-06)


### 🚀 Features

* add ApiKey model for dynamic admin API keys NOTICKET ([#223](https://github.com/wtfstudios1/wtf-monorepo/issues/223)) ([fe290d1](https://github.com/wtfstudios1/wtf-monorepo/commit/fe290d1b50749ef9b5cd1d6d88aa99ac8992832b))
* **auto-refund:** Add Kafka message handler for `GAME_SESSION_EXPIRE… WTF-120 ([#206](https://github.com/wtfstudios1/wtf-monorepo/issues/206)) ([8425def](https://github.com/wtfstudios1/wtf-monorepo/commit/8425def614ec805abce60e1207e518de9f2fc1b7))
* **platform-overview:** redesign flow diagram with distinct zones and updated visual elements ([b0fd703](https://github.com/wtfstudios1/wtf-monorepo/commit/b0fd703ab4c7cf0dd81e12fa5b03a24226fa0215))
* shared game code extraction to libs/game-ui WTF-199 ([#240](https://github.com/wtfstudios1/wtf-monorepo/issues/240)) ([d8375d3](https://github.com/wtfstudios1/wtf-monorepo/commit/d8375d3ca1094a76121c7d9229105fd0700d1c7a))
* **WTF-185:** implement event type multipliers in authenticate response WTF-185 ([#227](https://github.com/wtfstudios1/wtf-monorepo/issues/227)) ([dfc6d0b](https://github.com/wtfstudios1/wtf-monorepo/commit/dfc6d0b7d45ce4b31f02f36281e7a9f21958144c))


### 🐛 Bugfixes

* Data partitioning enabled in RDS instances NOTICKET ([#239](https://github.com/wtfstudios1/wtf-monorepo/issues/239)) ([22f500d](https://github.com/wtfstudios1/wtf-monorepo/commit/22f500d4671bbfec94583d56e90740580e3c0c00))
* fixed multiplier bgAlpha and added freeze for round completion ([#229](https://github.com/wtfstudios1/wtf-monorepo/issues/229)) ([c6fa247](https://github.com/wtfstudios1/wtf-monorepo/commit/c6fa247622efff7d69ec768dd70d160063eeae00))
* multiplier size and animation fixes and splash fixes ([#236](https://github.com/wtfstudios1/wtf-monorepo/issues/236)) ([c6a99f2](https://github.com/wtfstudios1/wtf-monorepo/commit/c6a99f2a7826602c378fdf1f6f8198080b8e6fd5))
* **royal-flush:** fixes based on WTF-184 and WTF-186 ([#222](https://github.com/wtfstudios1/wtf-monorepo/issues/222)) ([ffb2a31](https://github.com/wtfstudios1/wtf-monorepo/commit/ffb2a31e669336e2bd25d28ac75a26bd18d3aa82))
* **royal-flush:** integrated backend for multiplier outcomes WTF-186 ([#238](https://github.com/wtfstudios1/wtf-monorepo/issues/238)) ([e19dd45](https://github.com/wtfstudios1/wtf-monorepo/commit/e19dd45af5aacb137078f4604da6e7895e9091ed))
* **service-league-management:** Update STG math model WTF-176 ([#226](https://github.com/wtfstudios1/wtf-monorepo/issues/226)) ([57fcf02](https://github.com/wtfstudios1/wtf-monorepo/commit/57fcf0248565cbaeb765c42169c5c83426ce2c15))


### 🧰 Maintenance

* Added index for game analysis ([#237](https://github.com/wtfstudios1/wtf-monorepo/issues/237)) ([56abd59](https://github.com/wtfstudios1/wtf-monorepo/commit/56abd5914d7f734653a86fcf47df0bf6751ef692))
* **settings:** add frontend design plugin to settings and update legacy base URL in production values ([3ca52ae](https://github.com/wtfstudios1/wtf-monorepo/commit/3ca52aeabdda230ab309a6ad80ce9aebb3352d9f))

## [1.5.0](https://github.com/wtfstudios1/wtf-monorepo/compare/v1.4.0...v1.5.0) (2026-03-24)


### 🚀 Features

* added client side bet validation WTF-158 ([#211](https://github.com/wtfstudios1/wtf-monorepo/issues/211)) ([67dc59b](https://github.com/wtfstudios1/wtf-monorepo/commit/67dc59b4e55e3a46aac31fb32548cf156ac66a64))
* **audit-compliance:** Create persistent audit log storage infrastructure WTF-114 ([#204](https://github.com/wtfstudios1/wtf-monorepo/issues/204)) ([85564da](https://github.com/wtfstudios1/wtf-monorepo/commit/85564da606ca3e9c644648499ed729485609451a))
* **audit-compliance:** Integrated audit logging WTF-115 ([#210](https://github.com/wtfstudios1/wtf-monorepo/issues/210)) ([541701a](https://github.com/wtfstudios1/wtf-monorepo/commit/541701aa9f863e3650caeb4fa3fe15d0c9fcc4e9))
* implement risk level based bet limits and refactor related enti… WTF-171 ([#205](https://github.com/wtfstudios1/wtf-monorepo/issues/205)) ([8806b02](https://github.com/wtfstudios1/wtf-monorepo/commit/8806b02cef6255f17bc7f4c7709366e6d8680b18))
* **rate-limit:** refactor rate limiting to per-second sliding window with updated limits ([#212](https://github.com/wtfstudios1/wtf-monorepo/issues/212)) ([6c09c2b](https://github.com/wtfstudios1/wtf-monorepo/commit/6c09c2b3cff5c69d81550b0f2b5426e359cf551f))
* **royal-flush:** refinements ([#199](https://github.com/wtfstudios1/wtf-monorepo/issues/199)) ([b438cb5](https://github.com/wtfstudios1/wtf-monorepo/commit/b438cb5a422094680a633f2c7dc57f7a2942b602))
* **royal-flush:** update to version 7 with new multipliers and probabilities ([7b870ee](https://github.com/wtfstudios1/wtf-monorepo/commit/7b870ee7559483d6fdeb7343840fdbb079cc04d8))
* **security-hardening:** Implement failed authentication tracking and blocking WTF-124 ([#193](https://github.com/wtfstudios1/wtf-monorepo/issues/193)) ([f424c10](https://github.com/wtfstudios1/wtf-monorepo/commit/f424c1043a6239a3fab2c1ce6a6dac68b9b53318))
* **session-validation:** session validation caching - WTF-123 ([#195](https://github.com/wtfstudios1/wtf-monorepo/issues/195)) ([644797f](https://github.com/wtfstudios1/wtf-monorepo/commit/644797f8e107674b2c61eb81a02e7b153429bd80))
* **wtf-136:** bonus round refinements ([#201](https://github.com/wtfstudios1/wtf-monorepo/issues/201)) ([69a9858](https://github.com/wtfstudios1/wtf-monorepo/commit/69a9858ba3f33d8359b6dca7f73ca192eed34317))
* **wtf-154:** optimized selectors and bonus round lifecycle ([#209](https://github.com/wtfstudios1/wtf-monorepo/issues/209)) ([6be23f0](https://github.com/wtfstudios1/wtf-monorepo/commit/6be23f05b81d32dae384af731d715ea29149c630))
* **WTF-157:** bet limits in auth response ([#213](https://github.com/wtfstudios1/wtf-monorepo/issues/213)) ([38a4a9a](https://github.com/wtfstudios1/wtf-monorepo/commit/38a4a9ac1cc60e58306872b839ed43a43a0f23e0))
* **wtf-172:** hide header based on showDashboard query param , default false ([#207](https://github.com/wtfstudios1/wtf-monorepo/issues/207)) ([bde4ba7](https://github.com/wtfstudios1/wtf-monorepo/commit/bde4ba710df8f595f6e16fd56e339adc276984ef))
* **WTF-173:** bonus animations , timing and occurence updates ([#208](https://github.com/wtfstudios1/wtf-monorepo/issues/208)) ([6de81b5](https://github.com/wtfstudios1/wtf-monorepo/commit/6de81b53325ec90727dbcbb8309ff4005b2836a2))
* **WTF-178:** update betting ui ([#221](https://github.com/wtfstudios1/wtf-monorepo/issues/221)) ([1fdede6](https://github.com/wtfstudios1/wtf-monorepo/commit/1fdede6fd8554b69af1f6a1baf6cc6c75da431f2))


### 🐛 Bugfixes

* **GameControls:** remove unused risk level mapping and update bet placement logic ([b68d82d](https://github.com/wtfstudios1/wtf-monorepo/commit/b68d82daec95b7d6096d2a51ddacd3ab2b0c725c))
* replaced useGameAudio and useGameTextures hook with useAssets hook ([#202](https://github.com/wtfstudios1/wtf-monorepo/issues/202)) ([cb1dd09](https://github.com/wtfstudios1/wtf-monorepo/commit/cb1dd0937800e5136856fdec1c93b4fa03bf0055))
* **royal-flush:** fixed background music control on page visibility ([#217](https://github.com/wtfstudios1/wtf-monorepo/issues/217)) ([5359fab](https://github.com/wtfstudios1/wtf-monorepo/commit/5359fab5c0682095ec7b9f9f221bf18f4292cbdc))
* **royal-flush:** throttle added on gameplay and animations bug fixes ([#219](https://github.com/wtfstudios1/wtf-monorepo/issues/219)) ([d15b5c7](https://github.com/wtfstudios1/wtf-monorepo/commit/d15b5c7ca208927b45c259475a0b035486dd7542))


### 💅🏼 Test

* **aggregator-e2e:** expand e2e test coverage for untested endpoints NOTICKET ([#220](https://github.com/wtfstudios1/wtf-monorepo/issues/220)) ([9909948](https://github.com/wtfstudios1/wtf-monorepo/commit/9909948af3d5afd29cb33801b3323ec5fb185862))


### 🧰 Maintenance

* **cors.config:** simplify CORS configuration for development ([94f29a4](https://github.com/wtfstudios1/wtf-monorepo/commit/94f29a4994e934ee2a23965b93de346e4cb77d0f))
* update project architecture and commands in CLAUDE.md ([86d1a3b](https://github.com/wtfstudios1/wtf-monorepo/commit/86d1a3b17bb4a052d5f9f606c712199ec2eb8dfe))

## [1.4.0](https://github.com/wtfstudios1/wtf-monorepo/compare/v1.3.0...v1.4.0) (2026-03-10)


### 🚀 Features

* **ci:** add ignore_missing option to build configurations for production and stage ([a11d6f8](https://github.com/wtfstudios1/wtf-monorepo/commit/a11d6f81063a9698ad4b9bee213330a57a60651e))
* **config:** increase max concurrent tasks and update aggregator API URLs for production and staging ([0b3c787](https://github.com/wtfstudios1/wtf-monorepo/commit/0b3c787d4a35b3f68ae39fc047652047b543187a))
* **core:** added merchant game config module with bet limits - WTF-118 ([#169](https://github.com/wtfstudios1/wtf-monorepo/issues/169)) ([e43238d](https://github.com/wtfstudios1/wtf-monorepo/commit/e43238d4739039acf3ae7fe4434f9749a8c523fc))
* **core:** update game module with bet limits - WTF-118 ([#168](https://github.com/wtfstudios1/wtf-monorepo/issues/168)) ([1d0e518](https://github.com/wtfstudios1/wtf-monorepo/commit/1d0e5188be42093f0ee8fc858baf9590ff8e1a24))
* Create FlushGame orchestrator component WTF-136 ([#187](https://github.com/wtfstudios1/wtf-monorepo/issues/187)) ([da276cd](https://github.com/wtfstudios1/wtf-monorepo/commit/da276cd95f9c2e86049410de702f04a9de195509))
* **database:** update database connection handling and enable SSL configuration ([c01c86c](https://github.com/wtfstudios1/wtf-monorepo/commit/c01c86c5fdb6066557faa40a8cc6664ad28f2c69))
* **demo-balance:** implement demo balance service with caching and D… NOTICKET ([#185](https://github.com/wtfstudios1/wtf-monorepo/issues/185)) ([c9ebf38](https://github.com/wtfstudios1/wtf-monorepo/commit/c9ebf381f34ebaa9b8df7f49a000e3b6cf0cdcab))
* **health:** replace Prisma health check with raw database query for improved reliability ([0efbc2a](https://github.com/wtfstudios1/wtf-monorepo/commit/0efbc2a1cd259fc5362571af563091f8ad34ab93))
* **prisma:** Prisma 7 NOTICKET ([#179](https://github.com/wtfstudios1/wtf-monorepo/issues/179)) ([26e96f5](https://github.com/wtfstudios1/wtf-monorepo/commit/26e96f5adfeb7218dc2ae62b524c171d983cc06d))
* **royal-flush:** bet module integrated ([#189](https://github.com/wtfstudios1/wtf-monorepo/issues/189)) ([6faa27c](https://github.com/wtfstudios1/wtf-monorepo/commit/6faa27ce5e6a0c1441b4d3bdd6726da560f7e8fc))
* **security headers:** implemented security header implementation - WTF-125 ([#171](https://github.com/wtfstudios1/wtf-monorepo/issues/171)) ([91e402f](https://github.com/wtfstudios1/wtf-monorepo/commit/91e402fdc8578a4c948728696d45a6245e440cc2))
* **security-hardening:** Implement rate limiting per merchant and player WTF-122 ([#188](https://github.com/wtfstudios1/wtf-monorepo/issues/188)) ([fe3a196](https://github.com/wtfstudios1/wtf-monorepo/commit/fe3a1966a2cb97c59320d5e86d5d71c42f030cee))
* **sentry:** integrate Sentry release creation in CI/CD pipeline and set release version dynamically ([32c9562](https://github.com/wtfstudios1/wtf-monorepo/commit/32c95628ac4877370446907201c84f87ae5fe5f9))
* **shutdown:** Implement shutdown audit trail and pending transaction handling WTF-130 ([#162](https://github.com/wtfstudios1/wtf-monorepo/issues/162)) ([d2bb6db](https://github.com/wtfstudios1/wtf-monorepo/commit/d2bb6db29b9c902a5639d2a4d2e0b4f7b692cce7))
* **transaction:** enhance transaction handling by separating HTTP call from DB operations NOTICKET ([#182](https://github.com/wtfstudios1/wtf-monorepo/issues/182)) ([97bf080](https://github.com/wtfstudios1/wtf-monorepo/commit/97bf0807f6db91679cb8b184effa1777411ff693))
* **transaction:** optimize transaction commands for improved performance and reliability ([#183](https://github.com/wtfstudios1/wtf-monorepo/issues/183)) ([766b63f](https://github.com/wtfstudios1/wtf-monorepo/commit/766b63f89fb63a0684465b3e4a68fae3b6b36f97))
* **transaction:** optimize transaction handling by separating HTTP c… NOTICKET ([#181](https://github.com/wtfstudios1/wtf-monorepo/issues/181)) ([2fa49da](https://github.com/wtfstudios1/wtf-monorepo/commit/2fa49da15763099750a6a07acc5bfd885ae3bee4))


### 🐛 Bugfixes

* **exception:** improve error logging by removing redundant exception stack logging ([805d160](https://github.com/wtfstudios1/wtf-monorepo/commit/805d1607ee46a2559519b8d8ee81e5dcca5c28d7))
* **exception:** improve error logging by removing redundant exception stack logging ([eed295a](https://github.com/wtfstudios1/wtf-monorepo/commit/eed295a6de8e09245dea8985567624faad9d6804))


### 💅🏼 Test

* **logging:** add logging to game session command and activity service for improved traceability ([3190228](https://github.com/wtfstudios1/wtf-monorepo/commit/319022894d56baeb40e0cf3b2aa7a0f403946b3d))


### 🧰 Maintenance

* assets update ([#186](https://github.com/wtfstudios1/wtf-monorepo/issues/186)) ([536db1d](https://github.com/wtfstudios1/wtf-monorepo/commit/536db1da66948acb3932554544ef784e9aaf0e59))
* Flush Game - migration from legacy pixi ([#192](https://github.com/wtfstudios1/wtf-monorepo/issues/192)) ([6e88221](https://github.com/wtfstudios1/wtf-monorepo/commit/6e88221adfb7d5dcbd73c12b6a0127d078eb4815))
* **GameWrapper:** change props to readonly for better immutability ([1053314](https://github.com/wtfstudios1/wtf-monorepo/commit/1053314b360733588057849b75dc96c714779544))
* Increased max pods value ([#184](https://github.com/wtfstudios1/wtf-monorepo/issues/184)) ([12f1f86](https://github.com/wtfstudios1/wtf-monorepo/commit/12f1f86ada04158f9791e89a38d79e526a891f17))
* Merge remote-tracking branch 'origin/main' ([a3c6882](https://github.com/wtfstudios1/wtf-monorepo/commit/a3c6882e81d2e9d44b8280bb121c2b4dde885973))
* update rtp simulation script ([dc2031f](https://github.com/wtfstudios1/wtf-monorepo/commit/dc2031f6376587db0fd21158f46f10e5ca117224))

## [1.3.0](https://github.com/wtfstudios1/wtf-monorepo/compare/v1.2.0...v1.3.0) (2026-02-28)


### 🚀 Features

* **aggregator:** add session audit service WTF-107 ([#141](https://github.com/wtfstudios1/wtf-monorepo/issues/141)) ([ce4c8aa](https://github.com/wtfstudios1/wtf-monorepo/commit/ce4c8aa27d49307b6af0ab13c1a0679c19befa69))
* **ci:** add PR title validation checks for conventional format and ticket reference ([c65a854](https://github.com/wtfstudios1/wtf-monorepo/commit/c65a854bb0231cad2b92f93bc5de02f9fed21aaa))
* **command:** add Sentry tracing to command execution and improve logging ([db14752](https://github.com/wtfstudios1/wtf-monorepo/commit/db14752b2fc290e2faf956b3baa7208fe62181c3))
* **command:** implement transaction retry logic with exponential backoff ([ace6bb9](https://github.com/wtfstudios1/wtf-monorepo/commit/ace6bb9ed69c60beae7723d4a6b4bf589286a095))
* **core:** permission script added ([#157](https://github.com/wtfstudios1/wtf-monorepo/issues/157)) ([be831f8](https://github.com/wtfstudios1/wtf-monorepo/commit/be831f8370ccf6463e0deb3a68d0c92757c8c6de))
* export Royal Flush assets from Figma and organize in assets directory ([#155](https://github.com/wtfstudios1/wtf-monorepo/issues/155)) ([ec74a1f](https://github.com/wtfstudios1/wtf-monorepo/commit/ec74a1f65d8445a6f8887876f1b3d27f2c90f007))
* **game:** add isEncrypted and url fields to Game model and update r… ([#161](https://github.com/wtfstudios1/wtf-monorepo/issues/161)) ([ad03597](https://github.com/wtfstudios1/wtf-monorepo/commit/ad03597265a73e11a30e1b8ba684793eb9bcf76f))
* **health:** add timeout configuration to prisma health check and standardize job dispatcher logging ([adfa1c5](https://github.com/wtfstudios1/wtf-monorepo/commit/adfa1c503bb2d6cd0082a701ea8b9e8d1c2e7bba))
* implement FlushCanvas component for full-screen game rendering WTF-133 ([#143](https://github.com/wtfstudios1/wtf-monorepo/issues/143)) ([e159d49](https://github.com/wtfstudios1/wtf-monorepo/commit/e159d49b65f8cd271c58d9a1dcaeca41c2e517c1))
* **metrics:** add 'monitor' endpoint and update logging exclusions NOTICKET ([#167](https://github.com/wtfstudios1/wtf-monorepo/issues/167)) ([fd602d6](https://github.com/wtfstudios1/wtf-monorepo/commit/fd602d69c7716cca171f3af884456dd06b7844db))
* **metrics:** integrate MetricsModule for game gateway and league management ([f538b4e](https://github.com/wtfstudios1/wtf-monorepo/commit/f538b4eb7199b77bff7947a596a43e1d7f208ec5))
* **metrics:** update metrics endpoint path and make PrometheusModule global ([2d2b074](https://github.com/wtfstudios1/wtf-monorepo/commit/2d2b07454fed9085bf90c3784a6dbba353abf3ba))
* **release:** update pull request title pattern for releases ([f7d7b7c](https://github.com/wtfstudios1/wtf-monorepo/commit/f7d7b7cfdde34c3df11107f5ab19eb3e21668e69))
* **rng:** implement provably fair random number generation WTF-140 ([#173](https://github.com/wtfstudios1/wtf-monorepo/issues/173)) ([263eafa](https://github.com/wtfstudios1/wtf-monorepo/commit/263eafae5410658151f63642c29535f46da7ff1d))
* **sentry:** update Sentry configuration for improved tracing and profiling ([e811d99](https://github.com/wtfstudios1/wtf-monorepo/commit/e811d99541233b111c321e15043b009f69e1ad3e))
* **session:** implement concurrent session limits per player WTF-105 ([#138](https://github.com/wtfstudios1/wtf-monorepo/issues/138)) ([8037ae0](https://github.com/wtfstudios1/wtf-monorepo/commit/8037ae0778585e1b8b1372b53fdf6707222dd6f0))
* **shutdown:** implement shutdown state management and related services for game-gateway WTF-129 ([#154](https://github.com/wtfstudios1/wtf-monorepo/issues/154)) ([9d9d2b8](https://github.com/wtfstudios1/wtf-monorepo/commit/9d9d2b8d6de56634030152acee84a3a9157d5fdc))
* **simulation:** adjust transaction isolation level and enhance error handling NOTICKET ([#178](https://github.com/wtfstudios1/wtf-monorepo/issues/178)) ([df63ab6](https://github.com/wtfstudios1/wtf-monorepo/commit/df63ab6a7da9849375e390eff015da08ea3e9a35))
* **transaction:** add initialization log for TransactionModule and message queue subscription ([9763257](https://github.com/wtfstudios1/wtf-monorepo/commit/97632572327a4a6a93bc898254e51724111ebaf8))
* **transaction:** enhance transaction command handling and improve session creation logic ([11f7c5f](https://github.com/wtfstudios1/wtf-monorepo/commit/11f7c5f11ce5d7e360936e07000152d4f2dd7ebc))
* **WTF-100:** Implement balance display cache in redis for service-g… ([#150](https://github.com/wtfstudios1/wtf-monorepo/issues/150)) ([7a5cecb](https://github.com/wtfstudios1/wtf-monorepo/commit/7a5cecb12c85c1d9ed2b8dfb4842f96449c5bdd7))
* **WTF-102:** merchant error mappings ([#146](https://github.com/wtfstudios1/wtf-monorepo/issues/146)) ([7067d5b](https://github.com/wtfstudios1/wtf-monorepo/commit/7067d5b361619bee11adfde6fbe4e14b4914a7d1))
* WTF-129 Implement gateway shutdown enforcement via Kafka events ([#145](https://github.com/wtfstudios1/wtf-monorepo/issues/145)) ([82e276a](https://github.com/wtfstudios1/wtf-monorepo/commit/82e276ac3b31146e2a6cca04057bc0a6f0ddc09e))
* **WTF-147:** integrate FLUSH_EVENT and enhance math model calcul… ([#156](https://github.com/wtfstudios1/wtf-monorepo/issues/156)) ([3d43fe9](https://github.com/wtfstudios1/wtf-monorepo/commit/3d43fe9a4358616dc7448979fbe55f73c5919d82))


### 🐛 Bugfixes

* **ci:** update e2e test command to run in band and pass with no tests ([d583c4f](https://github.com/wtfstudios1/wtf-monorepo/commit/d583c4f2cdc344fc39dac06af986f097f07dc461))
* **logging:** exclude health and metrics endpoints from logging ([1cb7be7](https://github.com/wtfstudios1/wtf-monorepo/commit/1cb7be7f0fef1aef40befaf4a14072ad4c36c2cd))
* **merchant:** improve type handling and error logging in merchant se… ([#160](https://github.com/wtfstudios1/wtf-monorepo/issues/160)) ([6eb60f7](https://github.com/wtfstudios1/wtf-monorepo/commit/6eb60f7fa1b6b3bc0a7d595fc0afed22479442a9))
* PermissionBridge exposed to window ([#166](https://github.com/wtfstudios1/wtf-monorepo/issues/166)) ([a306d8b](https://github.com/wtfstudios1/wtf-monorepo/commit/a306d8b3aa2421278d7851bd1188bcdfd97544c4))
* **shutdown:** refactor shutdown state management and database schema ([#147](https://github.com/wtfstudios1/wtf-monorepo/issues/147)) ([56ff80c](https://github.com/wtfstudios1/wtf-monorepo/commit/56ff80c74224286f3d93c86fd78d3bd609595633))
* **transaction:** add merchant not found error handling in transaction commands ([8471569](https://github.com/wtfstudios1/wtf-monorepo/commit/847156959a3ce5e8dda8f7998bab7c98f94c75e1))
* **webhook:** improve error handling and logging for webhook calls ([#164](https://github.com/wtfstudios1/wtf-monorepo/issues/164)) ([172b37c](https://github.com/wtfstudios1/wtf-monorepo/commit/172b37c6ec926165f343a49ca35eb805e38a0073))


### 💅🏼 Test

* **e2e:** implement fake aggregator and legacy servers for testing environment ([b243d7b](https://github.com/wtfstudios1/wtf-monorepo/commit/b243d7b58d318a325a260d3b44a589544a5f86b9))
* **e2e:** refactor gateway e2e endpoints tests and add health checks ([61006ca](https://github.com/wtfstudios1/wtf-monorepo/commit/61006cab6f5eb81247cb2fe3c81fdda137a18b85))


### 🧰 Maintenance

* Added application metrics scrapper ([#163](https://github.com/wtfstudios1/wtf-monorepo/issues/163)) ([79b2bf2](https://github.com/wtfstudios1/wtf-monorepo/commit/79b2bf2344f94f56a91be97c086bcbe019ab3453))
* Added e2e tests in pipeline ([#158](https://github.com/wtfstudios1/wtf-monorepo/issues/158)) ([0b94a6a](https://github.com/wtfstudios1/wtf-monorepo/commit/0b94a6ada21f4a70bcf7f2418f2d917572a4f67e))
* **docker:** update Dockerfile for improved npm workspace resolution and add package.json files for all services ([4f77c8a](https://github.com/wtfstudios1/wtf-monorepo/commit/4f77c8a0a4b3b0de9ffa49121b7ece4b41d269af))
* **env:** create .env.test file for testing environment configuration ([5c42733](https://github.com/wtfstudios1/wtf-monorepo/commit/5c42733c47cb350a7684e6d002ba28ac5a9871bb))
* **jest:** rename jest config files and update coverage directory ([#159](https://github.com/wtfstudios1/wtf-monorepo/issues/159)) ([3a5a820](https://github.com/wtfstudios1/wtf-monorepo/commit/3a5a820d77086777d3d6ab5bcecb7cef7a33009f))
* refactoring shutdown on gateway ([#152](https://github.com/wtfstudios1/wtf-monorepo/issues/152)) ([8a214ce](https://github.com/wtfstudios1/wtf-monorepo/commit/8a214cebc94c7860b58298134ef00d20b1532a7a))
* **release:** update pull request title pattern for releases ([e9fcd2b](https://github.com/wtfstudios1/wtf-monorepo/commit/e9fcd2bcf64a43eda5e0f8503df33c585874ebe4))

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
