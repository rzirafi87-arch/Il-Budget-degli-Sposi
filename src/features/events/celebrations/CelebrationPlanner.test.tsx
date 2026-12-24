import '@testing-library/jest-dom';
import {act,fireEvent,render,screen,waitFor} from '@testing-library/react';
import CelebrationPlanner from './CelebrationPlanner';
import {emptyCelebrationPlan} from './model';
const mockSession=jest.fn();
jest.mock('@/lib/supabaseBrowser',()=>({getBrowserClient:()=>({auth:{getSession:()=>mockSession()}})}));
const make=(id='event-a',revision=2)=>({eventId:id,eventType:'birthday',revision,plan:{...emptyCelebrationPlan('birthday'),celebrantName:id}});
const response=(payload:unknown,status=200)=>({ok:status===200,status,json:async()=>payload});
let mockFetch:jest.Mock;
beforeEach(()=>{mockSession.mockReset().mockResolvedValue({data:{session:{access_token:'synthetic-token'}},error:null});mockFetch=jest.fn().mockResolvedValue(response(make()));global.fetch=mockFetch;});
it('loads only the displayed event and saves revision while preserving private notes outside the invitation',async()=>{
 const plan={...make().plan,eventDate:'2030-05-18',startTime:'18:00',venue:'Sala',replyBy:'2030-05-10',replyContact:'Organizzatore'};
 mockFetch.mockResolvedValueOnce(response({...make(),plan}));
 render(<CelebrationPlanner eventId="event-a" eventType="birthday"/>);
 fireEvent.change(await screen.findByLabelText('Note private'),{target:{value:'DO_NOT_SHARE'}});
 expect(screen.getByText(/Festeggio il mio compleanno/)).not.toHaveTextContent('DO_NOT_SHARE');
 mockFetch.mockResolvedValueOnce(response({...make('event-a',3),plan:{...plan,privateNotes:'DO_NOT_SHARE'}}));
 fireEvent.click(screen.getByRole('button',{name:'Salva festa'}));
 expect(await screen.findByRole('status')).toHaveTextContent('Festa salvata.');
 const request=mockFetch.mock.calls.find(([,options])=>options?.method==='PATCH');
 expect(JSON.parse(request![1].body)).toMatchObject({eventId:'event-a',revision:2,plan:{privateNotes:'DO_NOT_SHARE'}});
 expect(mockFetch.mock.calls[0][0]).toBe('/api/my/celebration-plan?eventId=event-a');
});
it('retains local changes on conflict without retrying an overwrite',async()=>{
 render(<CelebrationPlanner eventId="event-a" eventType="birthday"/>);
 fireEvent.change(await screen.findByLabelText('Luogo della festa'),{target:{value:'Luogo locale'}});
 mockFetch.mockResolvedValueOnce(response({},409));
 fireEvent.click(screen.getByRole('button',{name:'Salva festa'}));
 expect(await screen.findByRole('alert')).toHaveTextContent('modificata altrove');
 expect(screen.getByLabelText('Luogo della festa')).toHaveValue('Luogo locale');
 expect(mockFetch.mock.calls.filter(([,options])=>options?.method==='PATCH')).toHaveLength(1);
});
it('does not show a writable empty plan when the read fails or belongs to another event',async()=>{
 mockFetch.mockResolvedValue(response(make('event-b')));
 render(<CelebrationPlanner eventId="event-a" eventType="birthday"/>);
 expect(await screen.findByRole('alert')).toHaveTextContent('caricare');
 expect(screen.queryByRole('button',{name:'Salva festa'})).not.toBeInTheDocument();
});
it('ignores an obsolete event response after switching identity',async()=>{
 let resolve:(value:unknown)=>void=()=>{};
 mockFetch.mockReturnValueOnce(new Promise(r=>{resolve=r;}));
 const view=render(<CelebrationPlanner eventId="event-a" eventType="birthday"/>);
 await waitFor(()=>expect(mockFetch).toHaveBeenCalledTimes(1));
 mockFetch.mockResolvedValueOnce(response(make('event-b')));
 view.rerender(<CelebrationPlanner eventId="event-b" eventType="birthday"/>);
 expect(await screen.findByLabelText('Nome di chi festeggia')).toHaveValue('event-b');
 await act(async()=>{resolve(response(make('event-a')));});
 expect(screen.getByLabelText('Nome di chi festeggia')).toHaveValue('event-b');
});
it('keeps a date undecided and shows relative tasks without inventing deadlines',async()=>{
 render(<CelebrationPlanner eventId="event-a" eventType="birthday"/>);
 expect(await screen.findByLabelText(/Data della festa/)).toHaveValue('');
 expect(screen.getAllByText('Data da definire')).toHaveLength(6);
 expect(screen.getByLabelText('Età (facoltativa)')).toHaveValue(null);
});
