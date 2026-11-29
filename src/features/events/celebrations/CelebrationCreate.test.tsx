import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import CelebrationCreate from './CelebrationCreate';
const mockReplace=jest.fn(),mockSession=jest.fn();
jest.mock('next/navigation',()=>({useRouter:()=>({replace:mockReplace})}));
jest.mock('@/lib/supabaseBrowser',()=>({getBrowserClient:()=>({auth:{getSession:mockSession}})}));
let mockFetch:jest.Mock;
beforeEach(()=>{jest.clearAllMocks();mockSession.mockResolvedValue({data:{session:{access_token:'synthetic'}},error:null});mockFetch=jest.fn();global.fetch=mockFetch;Object.defineProperty(global.crypto,'randomUUID',{configurable:true,value:()=> '11111111-1111-4111-8111-111111111111'});});
it('retains the exact request after an ambiguous failure and navigates only on matching success',async()=>{
 mockFetch.mockRejectedValueOnce(Error('network'));
 render(<CelebrationCreate locale="it"/>);
 fireEvent.change(screen.getByLabelText('Tipo di festa'),{target:{value:'fifty'}});
 fireEvent.change(screen.getByLabelText('Nome della festa'),{target:{value:'Festa sintetica'}});
 fireEvent.click(screen.getByRole('button',{name:'Crea festa'}));
 expect(await screen.findByRole('alert')).toHaveTextContent('senza duplicarla');
 expect(screen.getByLabelText('Nome della festa')).toBeDisabled();expect(mockReplace).not.toHaveBeenCalled();
 mockFetch.mockResolvedValueOnce({ok:true,json:async()=>({eventId:'11111111-1111-4111-8111-111111111111',eventType:'fifty'})});
 fireEvent.click(screen.getByRole('button',{name:'Riprova creazione'}));
 await waitFor(()=>expect(mockReplace).toHaveBeenCalledWith('/it/anteprima/feste?eventId=11111111-1111-4111-8111-111111111111&type=fifty'));
 expect(mockFetch.mock.calls[0][1].body).toBe(mockFetch.mock.calls[1][1].body);
 expect(JSON.parse(mockFetch.mock.calls[0][1].body).plan.age).toBe(50);
});
it('keeps details editable if no authenticated request was sent',async()=>{
 mockSession.mockResolvedValue({data:{session:null},error:null});render(<CelebrationCreate locale="en"/>);
 fireEvent.change(screen.getByLabelText('Celebration name'),{target:{value:'Synthetic'}});
 fireEvent.click(screen.getByRole('button',{name:'Create celebration'}));
 await screen.findByRole('alert');expect(mockFetch).not.toHaveBeenCalled();expect(screen.getByLabelText('Celebration name')).toBeEnabled();
});
it('rejects a response for a different event',async()=>{
 mockFetch.mockResolvedValue({ok:true,json:async()=>({eventId:'foreign',eventType:'birthday'})});render(<CelebrationCreate locale="it"/>);
 fireEvent.change(screen.getByLabelText('Nome della festa'),{target:{value:'Synthetic'}});fireEvent.click(screen.getByRole('button',{name:'Crea festa'}));
 await screen.findByRole('alert');expect(mockReplace).not.toHaveBeenCalled();
});
