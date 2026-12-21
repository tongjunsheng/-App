/* Original Beijing guide scripts. Each row keeps the same meaning at both levels. */
(function (root) {
  'use strict';
  const chapters = [
    ['palace','故宫初见','故宫','午门前，向游客介绍故宫的历史。',[
      ['欢迎来到故宫！','Welcome to the Forbidden City!','Welcome, everyone, to the Forbidden City!','Forbidden City','紫禁城、故宫'],
      ['故宫有六百多年的历史。',"It's over six hundred years old.",'The Forbidden City dates back more than six hundred years.','six hundred','六百'],
      ['这里曾是明清两代的皇宫。','Ming and Qing emperors lived here.','It was the imperial palace of the Ming and Qing dynasties.','Ming and Qing','明清两代'],
      ['请抬头看看金色的屋顶。','Look up at the golden roofs.','If you look up, you can see the golden rooftops.','golden','金色的'],
      ['现在请跟我穿过午门。','Follow me through the Meridian Gate.','Please follow me as we walk through the Meridian Gate.','Meridian Gate','午门']
    ]],
    ['arrival','机场接团','机场','问好、自我介绍，带游客上车。',[
      ['大家好，欢迎来到北京！','Hello, everyone! Welcome to Beijing!',"It's a pleasure to welcome you all to Beijing!",'Beijing','北京'],
      ['我是大家今天的导游。',"I'm your guide today.","I'll be your tour guide for the day.",'guide','导游'],
      ['大家一路上还顺利吗？','How was your flight?','Did you all have a comfortable flight?','flight','航班、飞行旅程'],
      ['请确认带齐了所有行李。','Do you have all your bags?','Please make sure you have all your luggage.','bags','行李'],
      ['我们的大巴就在外面。','Our bus is right outside.','Our coach is waiting just outside the terminal.','outside','在外面']
    ]],
    ['wall','登上长城','长城','介绍长城，提醒游客注意脚下。',[
      ['我们到八达岭长城了。',"We're at the Great Wall at Badaling.","We've arrived at the Badaling section of the Great Wall.",'Badaling','八达岭'],
      ['看，长城沿着山脊蜿蜒起伏。','Look! The wall winds along the hills.','Notice how the wall winds along the mountain ridges.','winds','蜿蜒'],
      ['前面有一座瞭望塔。',"There's a watchtower ahead.",'You can see a watchtower just up ahead.','watchtower','瞭望塔'],
      ['这里的台阶有些陡。','The steps are steep here.','Some of the steps here are quite steep.','steep','陡峭的'],
      ['请慢慢走，注意脚下。','Go slowly. Watch your step.','Please take your time and watch your step.','step','脚步、台阶']
    ]],
    ['summer','漫步颐和园','颐和园','带游客在昆明湖边边走边看。',[
      ['欢迎来到颐和园。','Welcome to the Summer Palace!',"It's a pleasure to welcome you to the Summer Palace.",'Summer Palace','颐和园'],
      ['这里曾经是皇家园林。','This was an imperial garden.','This garden once belonged to the imperial family.','imperial','皇家的'],
      ['眼前的湖叫昆明湖。','This is Kunming Lake.','The lake in front of us is called Kunming Lake.','Kunming Lake','昆明湖'],
      ['远处是万寿山。','That is Longevity Hill.','In the distance, you can see Longevity Hill.','Longevity Hill','万寿山'],
      ['我们沿着长廊走吧。',"Let's walk along the Long Corridor.",'Please join me for a walk along the Long Corridor.','Long Corridor','长廊']
    ]],
    ['temple','走进天坛','天坛','走到祈年殿前，介绍建筑和用途。',[
      ['欢迎来到天坛。','Welcome to the Temple of Heaven!',"It's a pleasure to show you around the Temple of Heaven.",'Temple of Heaven','天坛'],
      ['前面就是祈年殿。','This is the Hall of Prayer for Good Harvests.','The building ahead is the Hall of Prayer for Good Harvests.','Good Harvests','丰收'],
      ['皇帝在这里祈求丰收。','Emperors prayed for good harvests here.','This is where emperors came to pray for a good harvest.','harvest','收成'],
      ['请看蓝色的屋顶。','Look at the blue roof.','Take a moment to look at the blue roof.','blue','蓝色'],
      ['我们在这里停一下，拍几张照片吧。',"Let's stop here for photos.","We'll pause here so you can take some photos.",'photos','照片']
    ]],
    ['meet','提醒集合','集合点','说清集合时间、地点和联系方式。',[
      ['大家有三十分钟自由活动。','You have thirty minutes of free time.','You have the next thirty minutes to explore on your own.','thirty','三十'],
      ['我们三点在这里集合。',"Let's meet here at three.",'Please be back at this meeting point at three.','three','三点'],
      ['请认准我的红旗。','Look for my red flag.','You can find me by looking for my red flag.','red flag','红旗'],
      ['如果您迷路了，请给我打电话。','If you get lost, please call me.','If you lose your way, please give me a call.','call','打电话'],
      ['大家还有什么问题吗？','Any questions?','Does anyone have any questions before we go?','questions','问题']
    ]]
  ];
  const courses = chapters.map(([id,title,place,goal,rows])=>({id,title,place,goal,lines:rows.map(([zh,easy,full,key,meaning])=>({zh,easy,full,key,meaning}))}));
  const norm=s=>s.replace(/[\s。，；！：、？,.!?;:“”‘’]/g,'').replace(/^各位游客朋友们|^各位游客/,'');
  const pairs=new Map(courses.flatMap(c=>c.lines).map(l=>[norm(l.zh),l]));
  const aliases=[
    ['欢迎来到北京','Welcome to Beijing!','Welcome to Beijing, everyone!'],
    ['大家好','Hello, everyone!','Hello, everyone!'],
    ['故宫是明清两代的皇家宫殿','Ming and Qing emperors lived here.','The Forbidden City was the imperial palace of the Ming and Qing dynasties.'],
    ['旧称紫禁城','It was called the Forbidden City.','It was formerly known as the Forbidden City.'],
    ['这里是故宫','This is the Forbidden City.','We are now at the Forbidden City.'],
    ['今天我将带领大家参观故宫',"I'll show you the Forbidden City today.","Today I'll take you on a tour of the Forbidden City."],
    ['今天我将带领大家参观拥有六百多年历史的故宫',"Today we'll visit the Forbidden City. It's over six hundred years old.","Today I'll show you around the Forbidden City, which dates back more than six hundred years."],
    ['故宫有六百多年的历史了',"It's over six hundred years old.",'The Forbidden City dates back more than six hundred years.'],
    ['故宫有600多年的历史',"It's over six hundred years old.",'The Forbidden City dates back more than six hundred years.'],
    ['欢迎来到八达岭长城','Welcome to the Great Wall at Badaling!','Welcome to the Badaling section of the Great Wall!'],
    ['请跟我来','Please follow me.','This way, please.'],
    ['请注意安全','Please stay safe.','Please take care as you walk.'],
    ['谢谢大家','Thank you, everyone!','Thank you all very much!']
  ];
  for(const [zh,easy,full] of aliases)pairs.set(norm(zh),{zh,easy,full});
  function split(text) {
    const out=[];
    for(const raw of text.replace(/\r/g,'').split('\n')){
      const s=raw.trim(); if(!s)continue;
      const [zh,easy,full]=s.split(/\s*[|｜\t]\s*/);
      if(zh&&easy&&/[a-z]/i.test(easy)){out.push({zh,easy,full:full||easy});continue}
      function put(v){
        v=v.trim();if(!v)return;
        const match=pairs.get(norm(v));
        if(match){out.push({...match,zh:v});return}
        if(/[，,]/.test(v)&&!/\d,\d/.test(v)){
          const clauses=v.replace(/([，,])/g,'$1\n').split('\n').filter(x=>x.trim());
          if(clauses.length>1&&(v.length>26||clauses.every(x=>pairs.has(norm(x))))){clauses.forEach(put);return}
        }
        out.push({zh:v,easy:'',full:''});
      }
      s.replace(/([。！？!?；;])/g,'$1\n').split('\n').forEach(put);
    }
    return out;
  }
  // A peeked answer can't increase the interval. Immediate retries don't earn multiple days.
  function rate(old,quality,now=Date.now()){
    const days=[1,3,7,14,30,60], prev=old||{};
    const count=(prev.count||0)+1;
    if(quality==='again')return {count,step:0,due:now+600000,last:now,quality};
    if(quality==='hint')return {count,step:0,due:now+3600000,last:now,quality};
    if(prev.quality==='solo'&&prev.due>now)return {...prev,count,last:now};
    const step=Math.min(days.length,(prev.step||0)+1);
    return {count,step,due:now+days[step-1]*86400000,last:now,quality};
  }
  const api={courses,split,rate};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.TourCorpus=api;
})(globalThis);
