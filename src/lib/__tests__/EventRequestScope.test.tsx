import {fireEvent,render,screen} from '@testing-library/react';
import {EventRequestScope,useEventFetch} from '../EventRequestScope';
function Probe({url='/api/my/guests'}:{url?:string}){
 const eventFetch=useEventFetch();
 return <button onClick={()=>void eventFetch(url,{method:'POST',headers:{Authorization:'Bearer synthetic','X-Expected-Event-Id':'override'},body:'{}'})}>Send</button>;
}
let mockFetch:jest.Mock;
beforeEach(()=>{mockFetch=jest.fn().mockResolvedValue({ok:true});global.fetch=mockFetch;});
it('binds reads and mutations to the displayed event, preserving authorization',()=>{
 render(<EventRequestScope eventId="event-a"><Probe/></EventRequestScope>);fireEvent.click(screen.getByText('Send'));
 const options=mockFetch.mock.calls[0][1];expect(options.headers.get('X-Expected-Event-Id')).toBe('event-a');expect(options.headers.get('Authorization')).toBe('Bearer synthetic');expect(options.body).toBe('{}');
});
it('keeps scopes independent and changes the header when the provider changes',()=>{
 const view=render(<EventRequestScope eventId="event-a"><Probe/></EventRequestScope>);fireEvent.click(screen.getByText('Send'));
 view.rerender(<EventRequestScope eventId="event-b"><Probe/></EventRequestScope>);fireEvent.click(screen.getByText('Send'));
 expect(mockFetch.mock.calls.map(([,options])=>options.headers.get('X-Expected-Event-Id'))).toEqual(['event-a','event-b']);
});
it('does not add event identity to external URLs',()=>{
 render(<EventRequestScope eventId="private-id"><Probe url="https://example.org/api/test"/></EventRequestScope>);fireEvent.click(screen.getByText('Send'));
 expect(mockFetch.mock.calls[0][1].headers['X-Expected-Event-Id']).toBe('override');
 expect(JSON.stringify(mockFetch.mock.calls[0])).not.toContain('private-id');
});
it('keeps ordinary module requests unchanged outside preview scope',()=>{
 render(<Probe/>);fireEvent.click(screen.getByText('Send'));
 expect(mockFetch.mock.calls[0][1].headers['X-Expected-Event-Id']).toBe('override');
});
