import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Mail, Send } from 'lucide-react';
import { getShareSummary } from '../lib/api';
import { toast } from 'sonner';

export const ShareDialog = ({ open, onOpenChange, itrId }) => {
  const [text, setText] = useState('');
  const [meta, setMeta] = useState({});

  useEffect(() => {
    if (open && itrId) {
      getShareSummary(itrId).then(res => {
        setText(res.text || '');
        setMeta(res);
      }).catch(() => toast.error('Could not build summary'));
    }
  }, [open, itrId]);

  const openWa = () => {
    const phone = (meta.client_phone || '').replace(/[^\d+]/g, '');
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };
  const openEmail = () => {
    const subject = `ITR Computation Summary — AY 2025-26`;
    const url = `mailto:${meta.client_email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    window.location.href = url;
  };
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl" data-testid="share-dialog">
        <DialogHeader><DialogTitle style={{fontFamily:'Newsreader'}}>Share Computation with Client</DialogTitle></DialogHeader>
        <Textarea data-testid="share-text" value={text} onChange={e => setText(e.target.value)}
          rows={14} className="font-mono text-xs" />
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={copy} data-testid="share-copy-btn">Copy</Button>
          <Button onClick={openEmail} className="bg-[#0B1D3A] text-white hover:bg-[#15315E]" data-testid="share-email-btn">
            <Mail className="w-4 h-4 mr-1" /> Email
          </Button>
          <Button onClick={openWa} className="bg-[#FFC72C] text-[#0B1D3A] hover:bg-[#F0B41A] font-semibold" data-testid="share-whatsapp-btn">
            <Send className="w-4 h-4 mr-1" /> WhatsApp
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
