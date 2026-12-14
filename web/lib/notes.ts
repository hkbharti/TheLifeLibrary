export const notes = [
 {slug:'database-indexes',title:'Choosing a database index',topic:'PostgreSQL',body:'Start with a real query. Compare EXPLAIN ANALYZE plans before and after adding an index, then account for the extra write cost.',code:'CREATE INDEX recent_entries\nON entry (owner_id, updated_at DESC);'},
 {slug:'sliding-window',title:'Longest substring without repeats',topic:'DSA · Sliding window',body:'Track the last seen position of each character. Advance the left boundary without moving it backwards. For ASCII input, the algorithm runs in O(n) time with O(1) auxiliary space.',code:'left = Math.max(left, next[c]);\nnext[c] = i + 1;\nbest = Math.max(best, i - left + 1);'},
 {slug:'resilient-search',title:'Keeping search available during inference failures',topic:'System design',body:'Bound the number of concurrent embedding requests. Apply a timeout and return keyword results when inference is unavailable.',code:null}
];
