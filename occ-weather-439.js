const occWeather439 = (() => {
  let airport = '';
  let message = '';
  let displayed = null, draft = null;
  const format = value => new Date(value).toISOString().slice(5,16).replace('T',' ')+' UTC';
  const inputDate = value => new Date(value).toISOString().slice(0,16);
  const crewActions = (item,button) => button('wx-crew:'+item.id+':approach','Try approach','link')+
    button('wx-crew:'+item.id+':hold','Hold','link')+button('wx-crew:'+item.id+':divert','Divert','link');

  function impact(snapshot, plan, reopening, button, escape) {
    if(!plan||!Number.isFinite(reopening)||reopening<=snapshot.n*60000)return '<p>Choose a future reopening time to preview departures.</p>';
    const from=plan.paused?plan.from:snapshot.n*60000;
    const flights=snapshot.list.filter(flight=>flight.d===plan.code&&
      !['Airborne','Cancelled','Diverted'].includes(flight.state)&&
      (flight.airportPaused?flight.dep*60000:(flight.at??flight.dep)*60000)>=from&&
      (flight.airportPaused?flight.dep*60000:(flight.at??flight.dep)*60000)<reopening);
    return flights.length?flights.map(flight=>{
      const published=format(flight.dep*60000);
      return '<div class="occ-weather-movement">'+button('occ-flight:'+flight.id,escape(flight.code+' · '+flight.o+' → '+flight.d),'link')+
        '<p>'+escape(flight.model)+' · '+published+' → '+format(reopening)+
        (plan.paused&&!flight.airportPaused?' · <b class="amber">Newly affected</b>':'')+'</p></div>';
    }).join(''):'<p>No departures in the displayed schedule are affected by this estimate.</p>';
  }

  function render(snapshot, weather, button, escape) {
    if (!weather.airports.some(plan=>plan.code===airport)) airport = weather.airports.find(plan=>plan.restricted||plan.paused)?.code || weather.airports[0]?.code;
    const plan = weather.airports.find(item=>item.code===airport);
    displayed = plan;
    const values=draft|| (plan&&{review:inputDate(plan.review),reopening:inputDate(plan.reopening)});
    const planOptions = weather.airports.map(item=>'<option value="'+escape(item.code)+'"'+(item===plan?' selected':'')+'>'+
      escape(item.code+' · '+item.city+(item.paused?' · departures paused':item.restricted?' · '+item.weather:''))+'</option>').join('');
    const crew=weather.crew.filter(item=>item.dst===airport&&item.deadline>snapshot.n*60000);
    const log=snapshot.log.filter(item=>item.airport===airport);

    return '<div class="wx439"><section><div class="cap"><h2>Airport weather plans</h2></div>'+
      (plan?'<form id="occ-weather-plan"><label>Airport<select id="occ-weather-airport">'+planOptions+'</select></label>'+
    '<p><b>'+escape(plan.weather)+'</b> · '+(plan.paused?'Departures paused'+(plan.review<=snapshot.n*60000?' · Review due':''):plan.restricted?'Weather restriction':'No departure pause')+'</p>'+
        '<div class="wx439-times"><label>Review (UTC)<input name="review" type="datetime-local" value="'+escape(values.review)+'" required></label>'+
        '<label>Estimated reopening (UTC)<input name="reopening" type="datetime-local" value="'+escape(values.reopening)+'" required></label></div>'+
        '<p>This holds departures bound for '+escape(plan.code)+' until explicitly resumed. Airborne decisions are handled separately.</p><div class="wx439-actions">'+
        '<button class="primary" type="submit">'+(plan.paused?'Update pause':'Pause departures to '+escape(plan.code))+'</button>'+
        (plan.paused?(plan.restricted?'<button type="button" disabled>Resume departures</button>':button('wx-resume','Resume departures','link')):'')+'</div>'+
        (message?'<p role="status">'+escape(message)+'</p>':'')+'</form>':'<p>Schedule a route to manage weather at its airports.</p>')+'</section>'+
      '<section><div class="cap"><h2>Affected departures</h2></div><div id="occ-weather-impact">'+
      impact(snapshot,plan,Date.parse(values?.reopening+'Z'),button,escape)+'</div></section>'+
      '<section><div class="cap"><h2>Inbound decisions</h2></div>'+
      (crew.length?crew.map(item=>'<div class="wx439-crew"><b>'+escape(item.code+' · '+item.tail+' · '+item.model)+'</b>'+
        '<p>'+escape(item.action)+' · Crew deadline '+format(item.deadline)+'</p>'+
        button('occ-decision:'+item.id,'Open '+escape(item.code)+' decision','primary')+'</div>').join(''):
        '<p>No inbound decisions pending at this airport.</p>')+'</section>'+
      '<section><div class="cap"><h2>Airport plan log</h2></div>'+
      (log.length?log.map(item=>'<p>'+format(item.time*60000)+' · '+escape(item.msg)+'</p>').join(''):'<p>No airport plan changes recorded.</p>')+'</section></div>';
  }

  function apply(api, data) {
    const review = Date.parse(String(data.get('review'))+'Z');
    const reopening = Date.parse(String(data.get('reopening'))+'Z');
    const ok = api.applyWeatherAirport(airport,true,review,reopening);
    if(ok)draft=null;
    message = ok?'Airport pause saved.':'Choose a future review at or before the reopening estimate.';
  }

  function command(api, key, value) {
    if (key==='wx-resume') {
      const ok = api.applyWeatherAirport(airport,false);
      if(ok)draft=null;
      message = ok?'Departures resumed.':'Airport plan could not be saved.';
      return ok;
    } else {
      const split = value.lastIndexOf(':');
      const ok = api.applyWeatherCrew(value.slice(0,split),value.slice(split+1));
      message = ok?'Crew instruction recorded.':'Crew instruction unavailable.';
      return ok;
    }
  }
  function refreshAllowed() {
    const form = document.getElementById('occ-weather-plan');
    return !form || !draft;
  }
  function preview(snapshot,form,button,escape){
    draft={review:form.elements.review.value,reopening:form.elements.reopening.value};
    document.getElementById('occ-weather-impact').innerHTML=impact(snapshot,displayed,Date.parse(draft.reopening+'Z'),button,escape);
  }
  return {render,apply,command,preview,crewActions,refreshAllowed,select(code){airport=code;message='';draft=null;}};
})();
