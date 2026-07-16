const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://mvicfnkyabczkdroxian.supabase.co';
const supabaseKey = 'sb_publishable_BHdAvoEckatn3fJlxzjASQ_cNmuwaDP';
const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { data, error } = await supabase.from('tasks').insert([
    {
      description: 'test',
      requesterId: '11111111-1111-1111-1111-111111111111',
      assigneeId: '22222222-2222-2222-2222-222222222222',
      status: 'PENDING_AI_REVIEW',
      riskScore: 50
    }
  ]).select().single();
  console.log('Error:', error);
  console.log('Data:', data);
}
test();
