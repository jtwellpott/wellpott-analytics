(function(){
  var NS='http://www.w3.org/2000/svg';
  function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}
  function fmt(v){return v.toLocaleString('de-DE');}
  function roundedTop(x,y,w,h,r){r=Math.min(r,w/2,h);return 'M'+x+','+(y+h)+'V'+(y+r)+'Q'+x+','+y+' '+(x+r)+','+y+'H'+(x+w-r)+'Q'+(x+w)+','+y+' '+(x+w)+','+(y+r)+'V'+(y+h)+'Z';}
  function roundedRight(x,y,w,h,r){r=Math.min(r,h/2,w);return 'M'+x+','+y+'H'+(x+w-r)+'Q'+(x+w)+','+y+' '+(x+w)+','+(y+r)+'V'+(y+h-r)+'Q'+(x+w)+','+(y+h)+' '+(x+w-r)+','+(y+h)+'H'+x+'Z';}
  function tipAt(tip,box,svg,cx,cy,html){var sb=svg.getBoundingClientRect(),bb=box.getBoundingClientRect(),vb=svg.viewBox.baseVal,s=sb.width/vb.width;tip.innerHTML=html;tip.style.left=(sb.left-bb.left+cx*s)+'px';tip.style.top=(sb.top-bb.top+cy*s)+'px';tip.style.opacity=1;}

  // Monthly bars
  var months=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt'];
  var full=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober'];
  var vals=[86,91,104,98,112,118,109,101,121,127];
  var svg=document.getElementById('svg-month'),box=document.getElementById('c-month'),tip=document.getElementById('tip-month');
  var L=34,R=8,T=18,B=24,W=520,H=220,pw=W-L-R,ph=H-T-B,max=150;
  [0,50,100,150].forEach(function(t){var y=T+ph-(t/max)*ph;el('line',{x1:L,x2:W-R,y1:y,y2:y,'class':'grid'},svg);var tx=el('text',{x:L-8,y:y+4,'text-anchor':'end','class':'axis'},svg);tx.textContent=t;});
  var step=pw/vals.length,bw=Math.min(30,step-8);
  vals.forEach(function(v,i){
    var x=L+i*step+(step-bw)/2,h=(v/max)*ph,y=T+ph-h;
    var bar=el('path',{d:roundedTop(x,y,bw,h,4),'class':'bar'},svg);
    var lb=el('text',{x:x+bw/2,y:H-6,'text-anchor':'middle','class':'axis'},svg);lb.textContent=months[i];
    if(i===vals.length-1){var dl=el('text',{x:x+bw/2,y:y-6,'text-anchor':'middle','class':'dlabel'},svg);dl.textContent=v;}
    var hit=el('rect',{x:L+i*step,y:T,width:step,height:ph,'class':'hit'},svg);
    function on(){bar.classList.add('on');tipAt(tip,box,svg,x+bw/2,y-4,'<b>'+full[i]+'</b><br>'+fmt(v)+' T€');}
    function off(){bar.classList.remove('on');tip.style.opacity=0;}
    hit.addEventListener('mouseenter',on);hit.addEventListener('mouseleave',off);hit.addEventListener('touchstart',on,{passive:true});
  });

  // Segment bars (horizontal)
  var segs=[['Handel',412],['Gastronomie',298],['Industrie',214],['Online-Shop',143]];
  var s2=document.getElementById('svg-seg'),box2=document.getElementById('c-seg'),tip2=document.getElementById('tip-seg');
  var L2=92,R2=40,T2=8,W2=320,rowH=48,bh=22,max2=450,pw2=W2-L2-R2;
  segs.forEach(function(s,i){
    var y=T2+i*rowH+(rowH-bh)/2,w=(s[1]/max2)*pw2;
    var nm=el('text',{x:L2-10,y:y+bh/2+4,'text-anchor':'end','class':'axis'},s2);nm.textContent=s[0];nm.setAttribute('style','font-size:12px;fill:#3d4757');
    var bar=el('path',{d:roundedRight(L2,y,w,bh,4),'class':'bar'},s2);
    var vl=el('text',{x:L2+w+6,y:y+bh/2+4,'class':'dlabel'},s2);vl.textContent=s[1];
    var hit=el('rect',{x:0,y:T2+i*rowH,width:W2,height:rowH,'class':'hit'},s2);
    var share=Math.round(s[1]/1067*1000)/10;
    function on(){bar.classList.add('on');tipAt(tip2,box2,s2,L2+w/2,y-2,'<b>'+s[0]+'</b><br>'+fmt(s[1])+' T€ · '+share.toLocaleString('de-DE')+' %');}
    function off(){bar.classList.remove('on');tip2.style.opacity=0;}
    hit.addEventListener('mouseenter',on);hit.addEventListener('mouseleave',off);hit.addEventListener('touchstart',on,{passive:true});
  });
  el('line',{x1:L2,x2:L2,y1:T2,y2:T2+segs.length*rowH,stroke:'#c9ced6','stroke-width':1},s2);
})();
