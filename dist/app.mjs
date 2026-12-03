import {devices as demoDevices,sample} from './demo.mjs'

const $=id=>document.getElementById(id)
const esc=v=>String(v??'Unavailable').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
let token=location.hash.slice(1)||sessionStorage.getItem('fieldbench-session')||''
if(location.hash){sessionStorage.setItem('fieldbench-session',token);history.replaceState(null,'',location.pathname)}
let mode='live',tab='Inspection',list=[],id='',snap=null,inventory=null,observations={},samples=[],monitor=false,interval=5,series='Memory used (%)',timer,step=0,epoch=0,scanning=false,sequence=0,deviceSync=0,job={},selectedReport='',compareReport=''
if(document.documentElement.dataset.offline){mode='demo';$('mode').value='demo';$('mode').disabled=true}
const hardware={
 'Display uniformity':'Open solid white, black, red, green and blue images on the handset. Inspect the entire panel at normal brightness.',
 'Touchscreen':'In a drawing app on the handset, draw continuous lines through every edge and corner. Verify two-finger zoom.',
 'Loudspeaker':'Play a known audio clip. Listen for distortion and dropouts.',
 'Earpiece and microphone':'With consent, make a test call. Verify both directions with a second person.',
 'Front and rear cameras':'Switch lenses, focus on near and far objects and review a short test recording.',
 'Proximity sensor':'During a test call, cover and uncover the sensor and verify screen blanking.',
 'Orientation sensor':'Enable auto-rotate with permission, rotate the handset in a supported app, then restore the setting.',
 'GPS':'With location permission, verify a fix outdoors in a maps application.',
 'Wi-Fi and Bluetooth':'Verify data transfer on a known network and audio through a paired accessory.',
 'Buttons and vibration':'Operate each physical button and trigger vibration from the handset.',
 'Charging port':'Use a known-good cable and adapter. Observe charging continuity without stressing the connector.',
 'Biometric authentication':'Ask the owner to unlock using an enrolled biometric and record their observation.'
}
const say=s=>{$('status').textConteoouÖÚ$z{-®éÜj×ÖÜÙ\šY\×JKÏSX]›Z[Š‹‹œÚ[Ë™š[\Š[X™\‹š\Ñš[š]JJKOSX]›X^
Ù\šY\Ëš[˜ÛY\Ê	ÉIÊOÌLL‹‹œÚ[Ë™š[\Š[X™\‹š\Ñš[š]JJBˆÛÛœÝO[OŒMŒJ‹[ÊKÊK[ÊJŒLÍBˆË™›ÛIÌLœÞ\Ý[K]ZIÎÙ›ÜŠ]OLÚOMÚJÊÊ^Û][ÊÊK[ÊJšKÍÙË™š[Ý[OIÈÍLŽY	ÎÙË™š[^
Ýš[™ÊX]œ›Ý[™
ŠJK‹JŠJNÙËœÝ›ÚÙTÝ[OIÈÙYLÙ‰ÎÙË˜™YÚ[”]

NÙË›[Ý™UÊÍJŠJNÙË›[™UÊËÚYJŠJNÙËœÝ›ÚÙJ
_BˆËœÝ›ÚÙTÝ[OIÈÌLÍYIÎÙË™š[Ý[OYËœÝ›ÚÙTÝ[NÙË›[™UÚYLŽÛ]\Ý[[ˆÚ[Ë™›Ü‘XXÚ

‹JOOžÚYŠO[[
^Û\Ý[[Ü™]\›ŸXÛÛœÝLÍŠÚJŠËÚYMŠKÓX]›X^
Ú[Ë›[™ÝLKJNÚYŠ\Ý
^ÙË˜™YÚ[”]

NÙË›[Ý™UÊ‹‹›\Ý
NÙË›[™UÊJŠJNÙËœÝ›ÚÙJ
_YË™š[™XÝ
L‹JŠKL‹
NÛ\ÝVÞJŠW_JBŸB™[˜Ý[Ûˆ[™[ÜŠ
^Âˆ™]\›ˆ[™[
	Ò[œÝ[YÛÙØ\™H[™™X]\™\ÉË”™XYXÚØYÙH˜[Y\È[™XÛ\™Y\™Ø\™H™X]\™\Èœ›ÛHHXÚØYÙHX[˜YÙ\‹ˆ™X]\™HXÛ\˜][ÛœÈ[™XØ]H]˜Z[Xš[]HÛ›KÜ‰Ü™XYJ
OØŠ	Ú[‰Ë	Ô™XY[™[ÜžIËYJN‰ÉßX
Ê[™[ÜžOÖÉØ\ÉË	ÜÞ\Ý[P\ÉË	Ù™X]\™\É×K›X\
ÏO˜]Z[ÏÝ[[X\žO‰Ù\ØÊØ\Î‰Õ\Ù\ˆXÚØYÙ\ÉËÞ\Ý[P\Î‰ÔÞ\Ý[HXÚØYÙ\ÉË™X]\™\Î‰ÑXÛ\™Y™X]\™\ÉßVÚ×J_OÜÝ[[X\žO™O‰Ù\ØÊ[™[ÜžVÚ×OÏÉÕ[˜]˜Z[X›IÊ_OÜ™OÙ]Z[Ï˜
Kš›Ú[Š	ÉÊN‰ÉÊJBŸB˜ÛÛœÝ›Ü›QšY[ÏVÉÐ\Ú[™\ÜÉË	Ò›ØˆØ\™	Ë	ÕXÚšXÚX[‰Ë	ÐÝ\ÝÛY\‰Ë	Ò[œÜXÝ[ÛˆÝYÙIË	Ô™\ÜY›Ø›[IË	Ô™[X\šÜÉ×B™[˜Ý[Ûˆ™\Ü[
Š^Âˆ™]\›ˆ‰Ù\ØÊ‹š›Ø‹\Ú[™\Üß	ÑšY[™[˜Ú	Ê_H0­ÈXYÛ›ÜÝXÈ™\ÜÚ‰Ü‹œÚ[OÉÔÒSUSUQS”ÔPÕSÓˆ0­È	Î‰ÉßIÙ\ØÊ‹šY
_H0­È	Ù\ØÊ™]È]J‹[YJKÓØØ[TÝš[™Ê
J_OÜ‰ÝX›JÉÑ]šXÙIË	Ð[™›ÚY	Ë	Õ™\šYšYYÛÝ™\˜YÙI×KÖÙ\ØÊ‹›[Ù[
K\ØÊ‹š[™›Ë[™›ÚY
K\ØÊ‹˜ÛÝ™\˜YÙJWWJ_O‰Ù›Ü›QšY[Ë™š[\ŠOœ‹š›Ø–Ù—JK›X\
O˜‰Ù\ØÊŠ_OØˆ	Ù\ØÊ‹š›Ø–Ù—J_X
Kš›Ú[Š	Ïœ‰Ê_OÜ‰ÜÚÝÐÚXÚÜÊ‹˜ÚXÚÜÊ_O•XÚšXÚX[ˆÚYÛ˜]\™H×××××××××××××××××××ÏÜ˜ŸB™[˜Ý[Ûˆ™\ÜšY]Ê
^ÂˆÛÛœÝ[\™\ÜÊ
KX[™š[™
OžšYOO\Ù[XÝY™\Ü
KÛÛ\X[™š[™
OžšYOOXÛÛ\\™T™\Ü
Bˆ]Ý]\[™[
	Ò[œÜXÝ[Ûˆ™XÛÜ™	Ë‰ÜÛ˜\ÉÔØ]™HHÝ\œ™[™XY[™ÜÈ[™ÝZYYØœÙ\˜][ÛœÈ\ÈH]Y™\Ü‰Î‰Ô[ˆ[ˆ[œÜXÝ[ÛˆÈ™YÚ[ˆH™]È™\Ü‰ßOÜ˜
ÊÛ˜\Ø]ˆÛ\ÜÏH™ÜšY›Ü›H‰Ù›Ü›QšY[Ë›X\
O˜X™[‰Ù\ØÊŠ_O[œ]]KYšY[H‰Ù\ØÊŠ_HˆX^[™ÝHŒÌˆ˜[YOH‰Ù\ØÊ›Ø–Ù—_	ÉÊ_HÛX™[˜
Kš›Ú[Š	ÉÊ_OÙ]‰ØŠ	ÜØ]™IË	ÔØ]™H™\Ü	ËYJ_X‰ÉÊJBˆÝ]
Ï\[™[
	ÔØ]™Y™\ÜÉË[›[™ÝØX™[”™\ÜÙ[XÝYHœXÚÔ™\ÜÜ[Ûˆ˜[YOHˆ”Ù[XÝ™\ÜÛÜ[Û‰ÛÜ[ÛœÊ[Ù[XÝY™\Ü
_OÜÙ[XÝÛX™[ˆ	ØŠ	ØÛX\‰Ë	Ñ[]H™\Ü\ÝÜžIÊ_X‰Ó›ÈØ]™Y™\ÜÈ[ˆ\ÈÛÜšÜÜXÙK‰ÊBˆYŠŠ^ÛÝ]
Ï\[™[
	Ô™\Ü™]šY]ÉË™\Ü[
ŠJØŠ	Üš[	Ë	Ôš[ÈØ]™H‰ÊJØŠ	ÚœÛÛ‰Ë	Ò”ÓÓ‰ÊJØŠ	ØÜÝ‰Ë	ÐÔÕ‰ÊJØŠ	Ú[	Ë	ÒS	ÊJBˆÝ]
Ï\[™[
	ÐÛÛ\\™H[œÜXÝ[ÛœÉËX™[ÛÛ\\™HÚ]Ù[XÝYH˜ÛÛ\\™HÜ[Ûˆ˜[YOHˆ”Ù[XÝ[›Ý\ˆ™\ÜÛÜ[Û‰ÛÜ[ÛœÊ[™š[\ŠOžšYOO\‹šY
KÛÛ\\™T™\Ü
_OÜÙ[XÝÛX™[˜
ÊÛÛ\ÝX›JÉÕ\Ý	Ë\ØÊÛÛ\šY
K\ØÊ‹šY
WK‹˜ÚXÚÜË›X\
OžØÛÛœÝXÛÛ\˜ÚXÚÜË™š[™
Ož›˜[YOOO]›˜[YJNÜ™]\›ˆÙ\ØÊ›˜[YJK˜YÙJËœ™\Ý[	Ó›Ý\ÝY	ÊJÉÈ	ÊÙ\ØÊË™]šY[˜ÙJK˜YÙJœ™\Ý[
JÉÈ	ÊÙ\ØÊ™]šY[˜ÙJW_JJN‰ÉÊJ_Bˆ™]\›ˆÝ]ŸB™[˜Ý[ÛˆÜ[ÛœÊ[Ù[
^Ü™]\›ˆ[›X\
O˜Ü[Ûˆ˜[YOH‰Ù\ØÊšY
_Hˆ	ÜÙ[OO^šYÉÜÙ[XÝY	Î‰ÉßO‰Ù\ØÊš›Ø–ÉÒ›ØˆØ\™	×_›[Ù[
_H0­È	Ù\ØÊšY
_OÛÜ[Û˜
Kš›Ú[Š	ÉÊ_B™[˜Ý[Ûˆ™[™\Š
^Âˆ	
	Ý]IÊK^ÛÛ[I
	ØÜ[X‰ÊK^ÛÛ[]X‚ˆØÝ[Y[œ]Y\žTÙ[XÝÜ[
	Û˜]ˆ]Û‰ÊK™›Ü‘XXÚ
OžØ‹˜Û\ÜÓ\ÝÙÙÛJ	ØXÝ]™IË‹™]\Ù]XOO]XŠNØ‹œÙ]]šX]J	Ø\šXKXÝ\œ™[	Ë‹™]\Ù]XOO]XÉÜYÙIÎ‰Ù˜[ÙIÊ_JBˆ	
	Ù[[Ñ›YÉÊKšY[[[ÙHOOIÙ[[ÉÂˆ	
	ÝšY]ÉÊKš[›™\’SJÒ[œÜXÝ[ÛŽš[œÜXÝ[Û‹\™Ø\™NšË[Ûš]ÜŽ›[Ûš]Ü•šY]Ë[™[ÜžNš[™[Ü‹™\ÜÎœ™\ÜšY]ßVÝX—JJ
BˆYŠØØ[›š[™ÊYØÝ[Y[œ]Y\žTÙ[XÝÜ[
	ÖÙ]KXXÝHœØØ[ˆ—KÙ]KXXÝHš[ˆ—IÊK™›Ü‘XXÚ
O˜‹™\ØX›Y]YJBˆYŠXOOIÓ[Ûš]Ü‰ÊYÜ˜\

BŸB™[˜Ý[ÛˆÜÝŠ›ÝÜÊ^Ü™]\›ˆ	×Q‘Q‘‰ÊÜ›ÝÜË›X\
›ÝÏOœ›ÝË›X\
OžÛ]ÏTÝš[™ÊÏÉÉÊNÚYŠ×–××J–ÏJÐWKË\Ý
ÊJ\ÏH‰ÈŠÜÎÜ™]\›ˆ	È‰ÊÜËœ™\XÙP[
	È‰Ë	Èˆ‰ÊJÉÈ‰ßJKš›Ú[Š	Ë	ÊJKš›Ú[Š	×—‰Ê_B™[˜Ý[ÛˆÝÛ›ØY
˜[YK]K\J^ØÛÛœÝ\›UT“˜Ü™X]SØš™XÝT“
™]È›ØŠÙ]WKÝ\_JJKOYØÝ[Y[˜Ü™X]Q[[Y[
	ØIÊNØKš™Y]\›ØK™ÝÛ›ØY[˜[YNØK˜ÛXÚÊ
NÜÙ][Y[Ý]


OO•T“œ™]›ÚÙSØš™XÝT“
\›
KŒ
_B™ØÝ[Y[˜Y]™[\Ý[™\Š	ØÛXÚÉË\Þ[˜ÈOOžÂˆÛÛœÝYK\™Ù]˜ÛÜÙ\Ý
	Ø]Û‰ÊNÚYŠ]
\™]\›‚ˆYŠ™]\Ù]XŠ^ÚYŠXOOIÓ[Ûš]Ü‰Ê^ÜÙ\]Y[˜ÙJÊÎÛ[Ûš]ÜY˜[ÙNØÛX\•[Y[Ý]
[Y\Š_]X]™]\Ù]XŽÜ™[™\Š
NÜ™]\›ŸBˆÛÛœÝO]™]\Ù]˜XÝˆYŠšYOOIÜ™Yœ™\Ú	Ê^Ø]ØZ]\ØÛÝ™\Š
NÜ™]\›ŸBˆYŠOOOIÜØØ[‰ßOOOIÚ[‰Ê^Ø]ØZ]ØØ[ŠOOOIÚ[‰ÏÉÚ[™[ÜžIÎ‰Ú[œÜXÝ	ÊNÜ™]\›ŸBˆYŠOËœÝ\ÕÚ]
	ÚÉÊJ^Û]OS[X™\ŠKœÛXÙJŠJK›ÝOI
	Û›ÝIÊÚJK˜[YKš[J
NÚYŠ[›ÝJ^ÜØ^J	Ñ[\ˆHØœÙ\™Y™Z]š[Üˆš\œÝ‰ÊNÜ™]\›Ÿ[ØœÙ\˜][ÛœÖÓØš™XÝšÙ^\Ê\™Ø\™JVÚWWO^Û›ÝK™\Ý[‰
	ÛÝ]	ÊÚJK˜[Y_NÜØ^J	ÓØœÙ\˜][Ûˆ™XÛÜ™Y›Üˆ\È[œÜXÝ[Û‹‰ÊNÜ™[™\Š
NÜ™]\›ŸBˆYŠOOOIÛ[Ûš]Ü‰Ê^ÜÙ\]Y[˜ÙJÊÎÛ[Ûš]ÜH[[Ûš]ÜŽØÛX\•[Y[Ý]
[Y\ŠNÚYŠ[Ûš]ÜŠ]XÚÊ
NÜ™[™\Š
NÜ™]\›ŸBˆYŠOOOIÛY]šXÜÉÊ^ØÛÛœÝÛÛÏVÉÝ[YIË	ÐÔH\ÞH
	JIË	ÓY[[ÜžH\ÙY
	JIË	Ð˜]\žH
0¬ÊI×NÙÝÛ›ØY
[ÙJÉË\Ø[\\Ë˜ÜÝ‰ËÜÝŠØÛÛË‹‹œØ[\\Ë›X\
ÏO˜ÛÛË›X\
ÏOœÖÚ×JJWJK	Ý^ØÜÝ‰ÊNÜ™]\›ŸBˆYŠXˆOOIÔ™\ÜÉÊ\™]\›‚ˆž^ÂˆÛÛœÝ[\™\ÜÊ
KX[™š[™
OžšYOO\Ù[XÝY™\Ü
BˆYŠOOOIÜØ]™IÉ‰œÛ˜\
^ÂˆÛÛœÝ›ÝÜÏVË‹‹œÛ˜\˜ÚXÚÜË‹‹˜ÚXÚÜÊ
WKÛ™O\›ÝÜË™š[\ŠO–ÉÔ\ÜÙY	Ë	ÕØ\›š[™ÉË	Ñ˜Z[Y	×Kš[˜ÛY\Êœ™\Ý[
JK›[™ÝˆÛÛœÝ™XÛÜ™^ÚYŠ[ÙOOOIÙ[[ÉÏÉÔÒSKIÎ‰Ñ‹IÊJØÜž\Ëœ˜[™ÛUURQ

KœÛXÙJLŠKÚ[N›[ÙOOOIÙ[[ÉË[YN›™]È]J
KÒTÓÔÝš[™Ê
KØ[\U[YNœÛ˜\[YK[Ù[™]šXÙJ
K›[Ù[[™›ÎœÛ˜\š[™›Ë™XY[™ÜÎœÛ˜\œ™XY[™Ë›ØŽžË‹‹š›ØŸKÚXÚÜÎœ›ÝÜËÛÝ™\˜YÙN™Û™JÉÈÈ	ÊÜ›ÝÜË›[™Ý
ÉÈÛÛ˜Û\Ú]™HÚXÚÜÉßBˆØØ[ÝÜ˜YÙKœÙ]][JÙ^J
K”ÓÓ‹œÝš[™ÚYžJÜ™XÛÜ™‹‹˜[JJNÜÙ[XÝY™\Ü\™XÛÜ™šYØÛÛ\\™T™\ÜIÉÎÜØ^J	Ô™\ÜØ]™YÛˆ\ÈÛÜšÜÝ][Û‹‰ÊNÜ™[™\Š
BˆY[ÙHYŠOOOIØÛX\‰É‰˜ÛÛ™š\›J	Ñ[]H]™\žHØ]™Y™\Ü[ˆ\ÈÛÜšÜÜXÙOÉÊJ^ÛØØ[ÝÜ˜YÙKœ™[[Ý™R][JÙ^J
JNÜÙ[XÝY™\ÜXÛÛ\\™T™\ÜIÉÎÜ™[™\Š
_Bˆ[ÙHYŠ‰‰˜OOOIÜš[	Ê^É
	Üš[Ý]	ÊKš[›™\’S\™\Ü[
ŠNÝÚ[™ÝËœš[

_Bˆ[ÙHYŠ‰‰˜OOOIÚœÛÛ‰ÊYÝÛ›ØY
‹šY
ÉËšœÛÛ‰Ë”ÓÓ‹œÝš[™ÚYžJ‹[ŠK	Ø\XØ][Û‹ÚœÛÛ‰ÊBˆ[ÙHYŠ‰‰˜OOOIØÜÝ‰ÊYÝÛ›ØY
‹šY
ÉË˜ÜÝ‰ËÜÝŠÖÉÔ™\Ü	Ë	Ñ]šXÙIË	Õ\Ý	Ë	Ô™\Ý[	Ë	Ñ]šY[˜ÙIË	ÓY]Ù	Ë	Ó™^Ý\	×K‹‹œ‹˜ÚXÚÜË›X\
ÏO–Ü‹šY‹›[Ù[Ë›˜[YKËœ™\Ý[Ë™]šY[˜ÙKË›Y]ÙË˜XÝ[Û—JWJK	Ý^ØÜÝ‰ÊBˆ[ÙHYŠ‰‰˜OOOIÚ[	ÊYÝÛ›ØY
‹šY
ÉËš[	Ë	ÏYØÝ\H[[[™ÏH™[ˆY]HÚ\œÙ]H]‹N]O‘šY[™[˜Ú™\ÜÝ]OXZ[‰ÊÜ™\Ü[
ŠJÉÏÛXZ[Ú[‰Ë	Ý^Ú[	ÊBˆXØ]Ú
\œŠ^ÜØ^J	Ô™\ÜÜ\˜][Ûˆ˜Z[Yˆ	ÊÙ\œ‹›Y\ÜØYÙJ_BŸJB™ØÝ[Y[˜Y]™[\Ý[™\Š	Ú[œ]	ËOOžÚYŠK\™Ù]™]\Ù]™šY[
Z›Ø–ÙK\™Ù]™]\Ù]™šY[OYK\™Ù]˜[Y_JB™ØÝ[Y[˜Y]™[\Ý[™\Š	ØÚ[™ÙIË\Þ[˜ÈOOžÂˆÝÚ]Ú
K\™Ù]šY
^ÂˆØ\ÙH	Û[ÙIÎœ™\Ù]

NÛ[ÙOYK\™Ù]˜[YNÛ\ÝV×NÚYIÉÎÜÙ[XÝY™\ÜXÛÛ\\™T™\ÜIÉÎÜØ^J	ÉÊNÜ™[™\Š
NØ]ØZ]\ØÛÝ™\Š
NØœ™XZÂˆØ\ÙH	Ù]šXÙIÎ™]šXÙTÞ[˜ÊÊÎÜ™\Ù]

NÚYYK\™Ù]˜[YNÜØ^J	ÉÊNÜ™[™\Š
NÚYŠ[ÙOOOIÛ]™IÊX]ØZ]ØØ[Š	Ú[œÜXÝ	ÊNØœ™XZÂˆØ\ÙH	ÜÙ\šY\ÉÎœÙ\šY\ÏYK\™Ù]˜[YNÜ™[™\Š
NØœ™XZÂˆØ\ÙH	Ú[\˜[	Îš[\˜[S[X™\ŠK\™Ù]˜[YJNØœ™XZÂˆØ\ÙH	ÜXÚÔ™\Ü	ÎœÙ[XÝY™\ÜYK\™Ù]˜[YNØÛÛ\\™T™\ÜIÉÎÜ™[™\Š
NØœ™XZÂˆØ\ÙH	ØÛÛ\\™IÎ˜ÛÛ\\™T™\ÜYK\™Ù]˜[YNÜ™[™\Š
NØœ™XZÂˆBŸJBšYŠØÝ[Y[™ØÝ[Y[[[Y[™]\Ù]\ØŠ]Ú[™ÝË˜Y]™[\Ý[™\Š	ÙšY[™[˜Ú]\Ø‹XÚ[™ÙIË

OOžÚYŠ[ÙOOOIÛ]™IÊY\ØÛÝ™\Š
_JBœ™[™\Š
NÙ\ØÛÝ™\Š
BœÙ][\˜[


OOžÚYŠYØÝ[Y[™ØÝ[Y[[[Y[™]\Ù]\Ø‰‰ˆYØÝ[Y[šY[‰‰ˆ\ØØ[›š[™É‰›[ÙOOOIÛ]™IÊY\ØÛÝ™\ŠYJ_KLŒ
B‚ƒBƒBƒBƒB