/* Pages « QCM gratuits » : clic sur une réponse = correction tout de suite + score. Sans ce script, « Voir la réponse » suffit. */
(function(){
  var Q=[].slice.call(document.querySelectorAll('.q')),S=document.getElementById('score'),fait=0,bon=0;
  Q.forEach(function(q){
    var c=+q.dataset.c,B=[].slice.call(q.querySelectorAll('button')),D=q.querySelector('details'),fini=false;
    function fin(k){
      if(fini)return;fini=true;
      B.forEach(function(b,i){b.disabled=true;if(i===c)b.classList.add('ok');else if(i===k)b.classList.add('ko');});
      if(k!=null){fait++;if(k===c)bon++;S.textContent=bon+' bonne'+(bon>1?'s':'')+' réponse'+(bon>1?'s':'')+' sur '+fait+(fait===Q.length?' · série terminée':'');}
      D.open=true;
    }
    B.forEach(function(b,i){b.addEventListener('click',function(){fin(i);});});
    D.addEventListener('toggle',function(){if(D.open)fin(null);});
  });
})();
