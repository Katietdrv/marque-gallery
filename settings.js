/* MARQUE SETTINGS. This is the only file you need to open.

   1. WHOP LINKS: paste each checkout link between the quotes. An empty one is fine:
      the client then reads that the payment link comes by email.
   2. READY: the estimate for each thing, in your own words. Backstage can change all of this.
   3. CHANGES and REFUND: what the client reads before sending the order.

   In Whop, set "Redirect after checkout" to: https://marque.gallery/#thank-you */
const SET={
  whop:{
    posts3:'', posts6:'', posts9:'',
    reel5:'',  reel10:'', reel15:'',
    name:'',
    website:'',
    all:''
  },
  ready:{
    posts3:'3 to 4 working days', posts6:'4 to 5 working days', posts9:'5 to 6 working days',
    reel5:'4 to 5 working days',  reel10:'5 to 6 working days', reel15:'6 to 7 working days',
    name:'7 to 9 working days',
    website:'5 to 7 working days',
    all:'12 to 15 working days'
  },
  note:'Counted from the moment we have everything from you.',
  // what people read on the three pages of the shop
  text:{
    posts:{t:'The posts',l:'Press the posters you love and see how they look on your page.',g:'We design every post ourselves, one by one. You get finished files, ready to upload.',m:'We keep the mood and fill it with your product, your logo and your colours.'},
    reel:{t:'The reels',l:'Listen, open, choose the one you love.',g:'Your product in motion and 3D, ready to upload.',m:'Same feeling, your product in the main role. With your logo, your colours and your story.'},
    site:{t:'The websites',l:'Drag to look around and press the one you like.',g:'You get the design: one index.html file, ready to open. Hosting, payments, logins and other backend work are not included.',m:'Same design, your identity. Your name, your photos, your colours and your words.'}
  },
  count:'burgundy', // the countdown before every film: silver, sepia, burgundy or gold
  off:[],
  changes:1,
  refund:'No money back, because everything is made specially for you. If something is not right, we fix it together in your round of changes. Your legal rights stay the same.'
};
