import type { PublishItem } from "../../../src/blocks/publish.js";

// Episode Hive title → reviewed TMDB release. Most have no zh-CN synopsis.
export const releases: Record<
	string,
	Pick<PublishItem, "mediaType" | "fallbackOverview"> & { tmdbId: number }
> = {
	"King's Ransom": {
		tmdbId: 54684,
		fallbackOverview:
			"1988 年，冰球巨星格雷茨基从埃德蒙顿转会洛杉矶，两座城市的球迷经历了截然不同的一天。",
	},
	"The Band That Wouldn't Die": {
		tmdbId: 54739,
		fallbackOverview:
			"小马队连夜迁走后，巴尔的摩的行进乐队仍在排练，等待职业橄榄球重返家乡。",
	},
	"Small Potatoes: Who Killed the USFL?": {
		tmdbId: 54734,
		fallbackOverview:
			"从春季开赛到与 NFL 对簿公堂，美国橄榄球联盟 USFL 为何只打了三个赛季？",
	},
	"Muhammad and Larry": {
		tmdbId: 54689,
		fallbackOverview:
			"1980 年，阿里重返拳台，面对的对手是曾陪他训练的拉里·霍姆斯。",
	},
	"Without Bias": {
		tmdbId: 54747,
		fallbackOverview:
			"被凯尔特人选中两天后，篮球新星伦·拜亚斯猝然离世，留下一个没能兑现的未来。",
	},
	"The Legend of Jimmy the Greek": {
		tmdbId: 54743,
		fallbackOverview:
			"绰号“希腊人”的吉米如何从拉斯维加斯的博彩业走进全美家庭的橄榄球直播？",
	},
	"The U": {
		tmdbId: 54744,
		fallbackOverview:
			"迈阿密大学橄榄球队在八十年代崛起，球员们把家乡街区的个性带进了大学赛场。",
	},
	"Winning Time: Reggie Miller vs. the New York Knicks": {
		tmdbId: 39185,
		fallbackOverview:
			"雷吉·米勒与尼克斯的季后赛交锋，也是一场与麦迪逊广场花园全场球迷的较量。",
	},
	"Guru of Go": {
		tmdbId: 54680,
		fallbackOverview:
			"保罗·韦斯特海德在洛约拉马利蒙特大学推行快攻战术，让一支大学球队掀起得分狂潮。",
	},
	"No Crossover: The Trial of Allen Iverson": {
		tmdbId: 143675,
		fallbackOverview:
			"一场保龄球馆冲突把高中生艾弗森送上法庭，也让家乡的种族分歧浮出水面。",
	},
	"Silly Little Game": {
		tmdbId: 54732,
		fallbackOverview:
			"1980 年，一群朋友在纽约餐馆里商量出一套玩法，日后的梦幻棒球由此诞生。",
	},
	"Run Ricky Run": {
		tmdbId: 54731,
		fallbackOverview:
			"2004 年，跑卫里基·威廉姆斯突然离开 NFL，试着弄清离开球场后自己想过怎样的生活。",
	},
	"The 16th Man": {
		tmdbId: 54737,
		fallbackOverview:
			"南非主办 1995 年橄榄球世界杯，曼德拉身穿跳羚队球衣走进了决赛现场。",
	},
	"Straight Outta L.A.": {
		tmdbId: 54735,
		fallbackOverview:
			"突袭者队在洛杉矶的十三个赛季里，银黑球衣如何成为当地嘻哈文化的一部分？",
	},
	"June 17, 1994": {
		tmdbId: 54683,
		fallbackOverview:
			"档案影像串起 1994 年 6 月 17 日的美国体坛，以及一场打断多路赛事直播的公路追逐。",
	},
	"The Two Escobars": {
		tmdbId: 53190,
		fallbackOverview:
			"球星安德烈斯和毒枭巴勃罗同姓埃斯科巴，两人的命运交织在哥伦比亚足球的兴衰中。",
	},
	"The Birth of Big Air": {
		tmdbId: 54741,
		fallbackOverview:
			"马特·霍夫曼一次次挑战腾空高度，也把小轮车运动带到了更大的舞台。",
	},
	"Jordan Rides the Bus": {
		tmdbId: 54682,
		fallbackOverview:
			"乔丹暂别篮球，坐上棒球小联盟的大巴，追寻他和父亲共同的梦想。",
	},
	"Little Big Men": {
		tmdbId: 54685,
		fallbackOverview:
			"1982 年，柯克兰少年棒球队登上世界之巅。那场胜利如何改变了孩子们的人生？",
	},
	"One Night in Vegas": {
		tmdbId: 54693,
		fallbackOverview:
			"从泰森和图派克的友谊，回望 1996 年拉斯维加斯拳赛后的那个夜晚。",
	},
	Unmatched: {
		tmdbId: 54746,
		fallbackOverview:
			"网坛宿敌埃弗特和纳芙拉蒂洛娃亲自讲述她们在漫长对决中建立的友谊。",
	},
	"The House of Steinbrenner": {
		tmdbId: 54742,
		fallbackOverview:
			"斯坦布伦纳执掌纽约洋基队数十年，他的经营方式如何改变了这支棒球队？",
	},
	"Into the Wind": {
		tmdbId: 54681,
		fallbackOverview:
			"失去一条腿后，特里·福克斯踏上横穿加拿大的长跑旅程，为癌症研究筹款。",
	},
	"Four Days In October": {
		tmdbId: 54677,
		fallbackOverview:
			"2004 年，波士顿红袜在连输三场后迎战纽约洋基，四天内改写了美联冠军赛的结局。",
	},
	"Once Brothers": {
		tmdbId: 54692,
		fallbackOverview:
			"彼得罗维奇和迪瓦茨曾并肩为南斯拉夫男篮效力。战火让两位好友渐行渐远，迪瓦茨多年后重访故地。",
	},
	"Tim Richmond: To the Limit": {
		tmdbId: 54745,
		fallbackOverview:
			"纳斯卡车手蒂姆·里士满以奔放的车风成名，却在职业生涯最耀眼时因病离开赛道。",
	},
	"Fernando Nation": {
		tmdbId: 54672,
		fallbackOverview:
			"1981 年，墨西哥投手费尔南多·巴伦苏埃拉在洛杉矶道奇队掀起了一场棒球热潮。",
	},
	"Marion Jones: Press Pause": {
		tmdbId: 54688,
		fallbackOverview:
			"短跑名将马里昂·琼斯承认曾使用违禁药物，她的奥运荣誉和公众形象随之改变。",
	},
	"The Best that Never Was": {
		tmdbId: 54740,
		fallbackOverview:
			"高中跑卫马库斯·杜普里曾让多所大学争抢，成名太早给他带来了什么？",
	},
	"Pony Excess": {
		tmdbId: 54694,
		fallbackOverview:
			"南卫理公会大学橄榄球队违规招募球员，遭遇整季停赛后艰难重建。",
	},
	Broke: {
		tmdbId: 136157,
		fallbackOverview:
			"昔日职业球员回顾自己的财务困境，讲述高薪、短暂的职业生涯和退役后的落差。",
	},
	"9.79*": {
		tmdbId: 142161,
		fallbackOverview:
			"回到 1988 年汉城奥运会男子百米决赛，追踪跑出 9 秒 79 的本·约翰逊和同场七位选手的命运。",
	},
	"There's No Place Like Home": {
		tmdbId: 175495,
		fallbackOverview:
			"一名堪萨斯球迷决心在拍卖会上买下奈史密斯手写的篮球规则原稿。",
	},
	Benji: {
		tmdbId: 180705,
		fallbackOverview:
			"芝加哥高中篮球明星本·威尔逊在新赛季前夕遇害，亲友和队友回忆他短暂的一生。",
	},
	"Ghosts of Ole Miss": {
		tmdbId: 247720,
		fallbackOverview:
			"1962 年，密西西比大学橄榄球队战绩辉煌，校园却因首位黑人学生入学陷入冲突。",
	},
	"You Don't Know Bo": {
		tmdbId: 149255,
		fallbackOverview:
			"从棒球场到橄榄球场，博·杰克逊如何让两项职业联赛的球迷同时为他着迷？",
	},
	"Survive and Advance": {
		tmdbId: 177869,
		fallbackOverview:
			"1983 年，北卡州立大学男篮一次次在淘汰边缘逆转，最终闯进 NCAA 冠军赛。",
	},
	"Elway to Marino": {
		tmdbId: 188509,
		fallbackOverview:
			"1983 年 NFL 选秀首轮选走六名四分卫，从埃尔维到马里诺，每一次选择都影响深远。",
	},
	"Hawaiian: The Legend of Eddie Aikau": {
		tmdbId: 233466,
		fallbackOverview:
			"夏威夷救生员埃迪·艾考既是大浪冲浪高手，也曾为海上遇险的同伴挺身而出。",
	},
	"Free Spirits": {
		tmdbId: 226667,
		fallbackOverview:
			"圣路易斯灵魂队在 ABA 留下许多传奇，老板在联盟合并时谈下的转播分成更令人意外。",
	},
	"No Mas": {
		tmdbId: 229353,
		fallbackOverview:
			"伦纳德和杜兰回顾两场经典拳赛，以及杜兰在复赛中突然放弃比赛的时刻。",
	},
	"Big Shot": {
		tmdbId: 188473,
		fallbackOverview:
			"年轻商人约翰·斯帕诺几乎买下纽约岛人冰球队，直到人们开始追问他的钱从哪里来。",
	},
	"This is What They Want": {
		tmdbId: 232048,
		fallbackOverview:
			"39 岁的康纳斯以外卡身份征战 1991 年美网，在纽约观众的助威下一路爆冷。",
	},
	"Bernie and Ernie": {
		tmdbId: 233330,
		fallbackOverview:
			"伯纳德·金与厄尼·格伦菲尔德从田纳西大学的篮球搭档成为相交数十年的朋友。",
	},
	"Youngstown Boys": {
		tmdbId: 243419,
		fallbackOverview:
			"一名跑卫和一名教练从扬斯敦走向俄亥俄州立大学橄榄球的巅峰，随后各自陷入风波。",
	},
	"The Price of Gold": {
		tmdbId: 251425,
		fallbackOverview:
			"1994 年美国花滑锦标赛期间，南希·克里根遇袭，公众的目光转向了对手托尼娅·哈丁。",
	},
	"Requiem for the Big East": {
		tmdbId: 259679,
		fallbackOverview:
			"初代大东联盟从地区对抗走向全国舞台，电视转播让大学篮球迎来了新的观众。",
	},
	"Bad Boys": {
		tmdbId: 265330,
		fallbackOverview:
			"回望底特律活塞的“坏小子”时代，强硬的防守和紧密的团队配合让他们连续两年夺冠。",
	},
	"Slaying the Badger": {
		tmdbId: 261813,
		fallbackOverview:
			"1986 年环法自行车赛上，勒蒙德和队友伊诺为争夺黄色领骑衫展开正面较量。",
	},
	"Playing for the Mob": {
		tmdbId: 297258,
		fallbackOverview:
			"黑帮成员亨利·希尔如何把波士顿学院篮球队卷入操纵比赛分差的丑闻？",
	},
	"The Day the Series Stopped": {
		tmdbId: 297590,
		fallbackOverview:
			"1989 年世界大赛第三场即将开打，旧金山湾区突发地震，棒球直播变成灾情报道。",
	},
	"When the Garden Was Eden": {
		tmdbId: 285599,
		fallbackOverview:
			"重访七十年代的麦迪逊广场花园，回顾纽约尼克斯两度夺得 NBA 总冠军的岁月。",
	},
	"Brian and The Boz": {
		tmdbId: 299638,
		fallbackOverview:
			"布赖恩·博斯沃思带儿子打开旧仓库，重新审视自己在橄榄球场上塑造的张扬形象。",
	},
	"Brothers in Exile": {
		tmdbId: 303096,
		fallbackOverview:
			"埃尔南德斯兄弟先后离开古巴，在美国职业棒球大联盟的投手丘上站稳脚跟。",
	},
	"Rand University": {
		tmdbId: 302701,
		fallbackOverview:
			"回到西弗吉尼亚州兰德镇，探访橄榄球明星兰迪·莫斯成长的地方。",
	},
	"The U Part 2": {
		tmdbId: 303098,
		fallbackOverview:
			"续篇追踪迈阿密大学橄榄球队如何走出违规风波，重新向全国冠军发起冲击。",
	},
	"Of Miracles and Men": {
		tmdbId: 324442,
		fallbackOverview:
			"从苏联冰球队员的视角重看 1980 年冬奥会，理解美国人所说的“冰上奇迹”对他们意味着什么。",
	},
	"I Hate Christian Laettner": {
		tmdbId: 328346,
		fallbackOverview:
			"杜克大学球星克里斯蒂安·莱特纳为何在赢得无数比赛的同时，也招来那么多嘘声？",
	},
	"Sole Man": {
		tmdbId: 329896,
		fallbackOverview:
			"桑尼·瓦卡罗把球鞋品牌带进校园，改变了篮球明星、大学和赞助商之间的关系。",
	},
	"Angry Sky": {
		tmdbId: 329898,
		fallbackOverview:
			"痴迷跳伞的卡车司机尼克·皮安塔尼达决心从平流层跃下，挑战高空跳伞纪录。",
	},
	"Trojan War": {
		tmdbId: 359035,
		fallbackOverview:
			"皮特·卡罗尔执教期间，南加州大学橄榄球队从重返强队行列到陷入风波。",
	},
	"The Prince of Pennsylvania": {
		tmdbId: 359037,
		fallbackOverview:
			"摔跤冠军舒尔茨兄弟与富豪赞助人杜邦的合作，如何一步步走向悲剧？",
	},
	"The Gospel According to Mac": {
		tmdbId: 359039,
		fallbackOverview:
			"科罗拉多大学教练比尔·麦卡特尼试图在橄榄球和宗教信仰之间找到平衡。",
	},
	"Chasing Tyson": {
		tmdbId: 359043,
		fallbackOverview:
			"霍利菲尔德等待多年，才终于迎来与迈克·泰森同台争夺拳王荣誉的机会。",
	},
	"Four Falls Of Buffalo": {
		tmdbId: 370606,
		fallbackOverview:
			"布法罗比尔连续四年打进超级碗又四次失利，队员们回忆一次次重新出发的滋味。",
	},
	"The '85 Bears": {
		tmdbId: 372632,
		fallbackOverview:
			"从组队到捧杯，1985 年的芝加哥熊队凭借强悍防守和鲜明个性征服了整个赛季。",
	},
	"Fantastic Lies": {
		tmdbId: 377210,
		fallbackOverview:
			"杜克大学男子长曲棍球队风波十年后，当事人重访指控、媒体报道和调查的全过程。",
	},
	"This Magic Moment": {
		tmdbId: 377460,
		fallbackOverview:
			"奥尼尔和“便士”哈达威带领年轻的奥兰多魔术迅速崛起，这对组合为何没能长久？",
	},
	Believeland: {
		tmdbId: 389297,
		fallbackOverview:
			"自 1964 年布朗队夺冠后，克利夫兰球迷经历了漫长的等待和一次次与冠军擦肩而过的时刻。",
	},
	"Doc & Darryl": {
		tmdbId: 377461,
		fallbackOverview:
			"大都会队的古登与斯特劳伯里年少成名，两人在球场外也经历了相似的低谷。",
	},
	"Phi Slama Jama": {
		tmdbId: 391301,
		fallbackOverview:
			"奥拉朱旺和德雷克斯勒领衔的休斯敦大学男篮，以扣篮和快攻风靡八十年代。",
	},
	"Hit It Hard": {
		tmdbId: 381047,
		fallbackOverview:
			"约翰·达利凭借惊人的开球距离和两座大满贯奖杯走红，高尔夫生涯也几经起伏。",
	},
	"Catholics Vs Convicts": {
		tmdbId: 419354,
		fallbackOverview:
			"一件带着挑衅口号的球迷衫，见证了 1988 年圣母大学与迈阿密大学的橄榄球对决。",
	},
	"This Was the XFL": {
		tmdbId: 425436,
		fallbackOverview:
			"职业摔角与电视转播界的两位老友联手创办 XFL，试图用娱乐秀的方式重塑橄榄球。",
	},
	"One and Not Done": {
		tmdbId: 429143,
		fallbackOverview:
			"约翰·卡利帕里培养出众多 NBA 新秀，他的大学篮球执教理念也一直备受争议。",
	},
	"Celtics/Lakers: Best of Enemies": {
		tmdbId: 223525,
		mediaType: "tv",
		fallbackOverview:
			"从伯德与“魔术师”约翰逊的对决，看凯尔特人和湖人如何在八十年代重塑 NBA。",
	},
	"Mike and the Mad Dog": {
		tmdbId: 445820,
		fallbackOverview:
			"纽约体育电台两位名嘴十九年的合作充满争执，也开创了新的球迷互动方式。",
	},
	"George Best: All by Himself": {
		tmdbId: 413785,
		fallbackOverview:
			"北爱尔兰球星乔治·贝斯特拥有罕见的足球天赋，成名后的生活却逐渐失控。",
	},
	"What Carter Lost": {
		tmdbId: 468886,
		fallbackOverview:
			"1988 年达拉斯卡特高中橄榄球队在赛场上势不可挡，场外的风波却改变了队员的未来。",
	},
	"Year of the Scab": {
		tmdbId: 460612,
		fallbackOverview:
			"1987 年 NFL 球员罢工期间，华盛顿队临时招来的替补球员打出三战全胜的战绩。",
	},
	Tommy: {
		tmdbId: 474661,
		fallbackOverview:
			"重量级拳手汤米·莫里森迅速登上拳坛高峰，又在短短几年间跌落。",
	},
	"Nature Boy": {
		tmdbId: 400638,
		fallbackOverview:
			"职业摔角明星里克·弗莱尔讲述“自然男孩”这个擂台角色如何影响了他的真实生活。",
	},
	"The Two Bills": {
		tmdbId: 501696,
		fallbackOverview:
			"帕塞尔斯与贝利切克曾携手执教，后来又各自带队。两位教练回顾多年的师徒情谊与竞争。",
	},
	"The Last Days of Knight": {
		tmdbId: 503414,
		fallbackOverview:
			"2000 年，印第安纳大学解雇名帅鲍勃·奈特，校方与这位传奇教练的矛盾就此公开。",
	},
	Seau: {
		tmdbId: 549424,
		fallbackOverview:
			"从萨摩亚移民家庭到 NFL 明星，亲友回顾朱尼尔·西奥的成长与退役生活。",
	},
	"42 to 1": {
		tmdbId: 569491,
		fallbackOverview:
			"赛前赔率悬殊，巴斯特·道格拉斯却在东京击倒了此前未尝败绩的泰森。",
	},
	"Deion's Double Play": {
		tmdbId: 579399,
		fallbackOverview:
			"1992 年，迪昂·桑德斯试图在同一天兼顾 NFL 橄榄球赛和棒球季后赛。",
	},
	"The Dominican Dream": {
		tmdbId: 597620,
		fallbackOverview:
			"多米尼加移民家庭出身的费利佩·洛佩斯在高中就成为篮球明星，随后不得不面对巨大的期待。",
	},
	Qualified: {
		tmdbId: 576698,
		fallbackOverview:
			"珍妮特·格思里克服偏见与赛车装备的限制，争取印第安纳波利斯 500 英里大赛的参赛资格。",
	},
	"The Good, The Bad, The Hungry": {
		tmdbId: 594498,
		fallbackOverview:
			"小林尊与乔伊·切斯特纳特争夺热狗大赛冠军，把竞技大胃王比赛带入大众视野。",
	},
	"Rodman: For Better or Worse": {
		tmdbId: 604839,
		fallbackOverview:
			"从默默无闻到成为篮板王，丹尼斯·罗德曼回顾自己的篮球生涯与场外生活。",
	},
	"Chuck & Tito": {
		tmdbId: 638182,
		fallbackOverview:
			"查克·利德尔和蒂托·奥尔蒂斯从训练伙伴变成对手，两人的恩怨伴随 UFC 一同成长。",
	},
	Vick: {
		tmdbId: 668060,
		fallbackOverview:
			"四分卫迈克尔·维克在职业巅峰入狱，重返 NFL 后仍要面对公众对他的质疑。",
	},
	Lance: {
		tmdbId: 656692,
		fallbackOverview:
			"兰斯·阿姆斯特朗回望自己的自行车生涯，从抗癌复出到因兴奋剂丑闻失去环法冠军头衔。",
	},
	"Be Water": {
		tmdbId: 653733,
		fallbackOverview:
			"李小龙在香港与美国之间追寻表演机会，用自己的方式改变银幕上的功夫形象。",
	},
	"Long Gone Summer": {
		tmdbId: 705076,
		fallbackOverview:
			"1998 年夏天，麦克格威尔与索萨展开追逐，争相打破大联盟单季本垒打纪录。",
	},
	"The Life and Trials of Oscar Pistorius": {
		tmdbId: 113282,
		mediaType: "tv",
		fallbackOverview:
			"南非短跑名将奥斯卡·皮斯托瑞斯从残奥会走上奥运赛场，后因女友身亡受审。",
	},
	"The Infinite Race": {
		tmdbId: 749584,
		fallbackOverview:
			"墨西哥塔拉乌马拉人的长跑传统吸引了世界各地的跑者，当地社区却面临新的生存压力。",
	},
	"Al Davis vs. The NFL": {
		tmdbId: 785483,
		fallbackOverview:
			"借助档案影像与数字技术，重现突袭者队老板阿尔·戴维斯和 NFL 管理层的多年交锋。",
	},
	Breakaway: {
		tmdbId: 849781,
		fallbackOverview:
			"篮球名将玛雅·摩尔暂停职业生涯，为一名被判入狱的男子争取重新审理的机会。",
	},
	"Once Upon a Time in Queens": {
		tmdbId: 136084,
		mediaType: "tv",
		fallbackOverview:
			"重访 1986 年的纽约皇后区，个性迥异的大都会队球员回忆那个夺冠赛季。",
	},
	"The Tuck Rule": {
		tmdbId: 929174,
		fallbackOverview:
			"突袭者与爱国者的一场雪战中，裁判依据收球规则改判，改变了布雷迪的职业轨迹。",
	},
	Shark: {
		tmdbId: 942688,
		fallbackOverview:
			"高尔夫名将格雷格·诺曼重返奥古斯塔，回忆自己在美国大师赛上痛失领先优势的一天。",
	},
	"The Greatest Mixtape Ever": {
		tmdbId: 977695,
		fallbackOverview:
			"九十年代的街头篮球借助 AND1 集锦录像带走出社区球场，改变了一代人的打球方式。",
	},
	"Dream On": {
		tmdbId: 985301,
		fallbackOverview:
			"1996 年美国女篮在亚特兰大奥运会八战全胜，队员们讲述金牌背后的漫长备战。",
	},
	"Jeanette Lee Vs.": {
		tmdbId: 1046894,
		fallbackOverview:
			"绰号“黑寡妇”的珍妮特·李以鲜明的个人风格和精湛球技在职业台坛闯出名堂。",
	},
	"Bullies of Baltimore": {
		tmdbId: 1082095,
		fallbackOverview:
			"巴尔的摩乌鸦队的球员们重聚，回忆那支靠防守赢下超级碗的队伍。",
	},
	"The American Gladiators Documentary": {
		tmdbId: 225025,
		mediaType: "tv",
		fallbackOverview:
			"《美国角斗士》的选手和制作团队回忆这档九十年代电视竞技节目的幕后故事。",
	},
	"The Luckiest Guy in the World": {
		tmdbId: 222025,
		mediaType: "tv",
		fallbackOverview:
			"篮球名人堂成员比尔·沃顿回顾自己的大学连胜纪录、NBA 冠军、伤病与音乐情缘。",
	},
	"The Great Heisman Race of 1997": {
		tmdbId: 1210159,
		fallbackOverview:
			"1997 年，多位日后扬名职业赛场的大学橄榄球明星展开海斯曼奖角逐。",
	},
	"The Minister of Defense": {
		tmdbId: 1195321,
		fallbackOverview:
			"在球场上以防守闻名的雷吉·怀特，也在场外努力践行自己的宗教信仰。",
	},
	"I'm Just Here for the Riot": {
		tmdbId: 1104261,
		fallbackOverview:
			"2011 年温哥华加人队输掉斯坦利杯决赛抢七大战，市中心的骚乱被无数镜头记录下来。",
	},
	"False Positive": {
		tmdbId: 1278262,
		fallbackOverview:
			"短跑名将布奇·雷诺兹因药检结果被禁赛，随后为证明清白展开漫长抗争。",
	},
	"No Scope: The Story of FaZe Clan": {
		tmdbId: 1307819,
		fallbackOverview:
			"FaZe Clan 从游戏视频团队发展为知名电竞组织，快速扩张也带来一连串危机。",
	},
	"American Son": {
		tmdbId: 1120367,
		fallbackOverview:
			"1989 年，17 岁的张德培问鼎法网。影片回顾这位华裔网球少年一路爆冷的夺冠之旅。",
	},
	"Dude Perfect: A Very Long Shot": {
		tmdbId: 1321872,
		fallbackOverview:
			"Dude Perfect 的伙伴们从拍摄花式投篮起步，讲述走红网络后各自付出的代价。",
	},
	"Stolen Gold": {
		tmdbId: 1357929,
		fallbackOverview:
			"悉尼残奥会西班牙篮球队的队长拉蒙·托雷斯，直面那枚金牌背后的参赛资格造假事件。",
	},
	"The New York Sack Exchange": {
		tmdbId: 1399108,
		fallbackOverview:
			"回到八十年代，重温纽约喷气机队四名防守前锋如何让对手的四分卫疲于奔命。",
	},
	"Empire Skate": {
		tmdbId: 1465776,
		fallbackOverview:
			"纽约街头的滑手们回忆九十年代的滑板文化，以及 Supreme 从当地滑板店起步的岁月。",
	},
	"Berlusconi: Condemned to Win": {
		tmdbId: 1545143,
		fallbackOverview:
			"贝卢斯科尼接手 AC 米兰后，俱乐部的成功如何为他打开通往意大利政坛的大门？",
	},
	"Boo-Yah: A Portrait of Stuart Scott": {
		tmdbId: 1595856,
		fallbackOverview:
			"体育主播斯图尔特·斯科特将嘻哈文化带进演播室，改变了美国体育新闻的表达方式。",
	},
	"The Philly Special": {
		tmdbId: 1625396,
		fallbackOverview:
			"球员、教练和球迷重温费城老鹰首夺超级碗时那次出人意料的接球达阵。",
	},
	"14 Days in Gainesville": {
		tmdbId: 1771431,
		fallbackOverview:
			"1990 年，新教练斯普里尔给佛罗里达大学橄榄球队带来希望，连环命案却让盖恩斯维尔陷入恐慌。",
	},
	"Give Me the Ball!": {
		tmdbId: 1596314,
		fallbackOverview:
			"网球名将比利·简·金与亲友回顾她为争取平等而做出的选择，以及这些选择带来的个人代价。",
	},
};
