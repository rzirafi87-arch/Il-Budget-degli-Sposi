import {act,render,screen,waitFor} from '@testing-library/react';
import CelebrationModule from './CelebrationModule';
const mockSession=jest.fn();
jest.mock('@/lib/supabaseBrowser',()=>({getBrowserClient:()=>({auth:{getSession:mockSession}})}));
let mockFetch:jest.Mock;
beforeEach(()=>{mockSession.mockResolvedValue({data:{session:{access_token:'synthetic'}},error:null});mockFetch=jest.fn();global.fetch=mockFetch;});
const view=(id='event-a')=><CelebrationModule eventId={id} eventType="birthday" locale="it"><p>PRIVATE_MODULE</p></CelebrationModule>;
it('does not mount a shared module for a different event',async()=>{
 mockFetch.mockResolvedValue({ok:true,json:async()=>({eventId:'event-b',eventType:'birthday'})});render(view());
 await screen.findByRole('alert');expect(screen.queryByText('PRIVATE_MODULE')).not.toBeInTheDocument();
});
it('mounts after authorization and suppresses obsolete authorizations after switching',async()=>{
 let resolve:(value:unknown)=>void=()=>{};mockFetch.mockReturnValueOnce(new Promise(r=>{resolve=r;}));
 const rendered=render(view());await waitFor(()=>expect(mockFetch).toHaveBeenCalledTimes(1));
 mockFetch.mockResolvedValueOnce({ok:false});rendered.rerender(view('event-b'));await screen.findByRole('alert');
 await act(async()=>resolve({ok:true,json:async()=>({eventId:'event-a',eventType:'birthday'})}));
 expect(screen.queryByText('PRIVATE_MODULE')).not.toBeInTheDocument();
});
it('mounts a module only for the matching current identity',async()=>{
 mockFetch.mockResolvedValue({ok:true,json:async()=>({eventId:'event-a',eventType:'birthday'})});render(view());
 expect(await screen.findByText('PRIVATE_MODULE')).toBeInTheDocument();
 expect(mockFetch.mock.calls[0][0]).toBe('/api/my/celebration-plan?eventId=event-a');
});
