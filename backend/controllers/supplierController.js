const db = require('../config/db');

// @desc    Get all business partners
// @route   GET /api/partners
// @access  Private
exports.getAllPartners = async (req, res) => {
  try {
    const { search, type, status } = req.query;

    let query = 'SELECT * FROM business_partners WHERE 1=1';
    const params = [];

    // Type filter (supplier, customer, both)
    if (type) {
      if (type === 'supplier') {
        query += ' AND is_supplier = TRUE';
      } else if (type === 'customer') {
        query += ' AND is_customer = TRUE';
      } else if (type === 'both') {
        query += ' AND is_supplier = TRUE AND is_customer = TRUE';
      }
    }

    // Status filter
    if (status && status !== 'all') {
      query += ' AND (supplier_status = ? OR customer_status = ?)';
      params.push(status, status);
    }

    // Search filter
    if (search) {
      query += ' AND (name LIKE ? OR contact_person LIKE ? OR email LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY created_at DESC';

    const [partners] = await db.query(query, params);

    res.status(200).json({
      success: true,
      count: partners.length,
      data: partners
    });

  } catch (error) {
    console.error('Get partners error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching business partners'
    });
  }
};

// @desc    Get single business partner
// @route   GET /api/partners/:id
// @access  Private
exports.getPartner = async (req, res) => {
  try {
    const [partners] = await db.query(
      'SELECT * FROM business_partners WHERE id = ?',
      [req.params.id]
    );

    if (partners.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Business partner not found'
      });
    }

    res.status(200).json({
      success: true,
      data: partners[0]
    });

  } catch (error) {
    console.error('Get partner error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching business partner'
    });
  }
};

// @desc    Create new business partner
// @route   POST /api/partners
// @access  Private
exports.createPartner = async (req, res) => {
  try {
    const {
      name,
      contact_person,
      phone,
      email,
      address,
      city,
      is_supplier,
      is_customer,
      supplier_status,
      customer_status
    } = req.body;

    // Validation
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Partner name is required'
      });
    }

    if (!is_supplier && !is_customer) {
      return res.status(400).json({
        success: false,
        message: 'Partner must be either a supplier, customer, or both'
      });
    }

    // Check if partner with same name already exists
    const [existing] = await db.query(
      'SELECT id FROM business_partners WHERE name = ?',
      [name]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Business partner with this name already exists'
      });
    }

    // Insert partner
    const [result] = await db.query(
      `INSERT INTO business_partners 
       (name, contact_person, phone, email, address, city, 
        is_supplier, is_customer, supplier_status, customer_status, created_by) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        contact_person || null,
        phone || null,
        email || null,
        address || null,
        city || null,
        is_supplier || false,
        is_customer || false,
        is_supplier ? (supplier_status || 'active') : null,
        is_customer ? (customer_status || 'active') : null,
        req.user.id
      ]
    );

    // Get the created partner
    const [newPartner] = await db.query(
      'SELECT * FROM business_partners WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Business partner created successfully',
      data: newPartner[0]
    });

  } catch (error) {
    console.error('Create partner error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating business partner'
    });
  }
};

// @desc    Update business partner
// @route   PUT /api/partners/:id
// @access  Private
exports.updatePartner = async (req, res) => {
  try {
    const {
      name,
      contact_person,
      phone,
      email,
      address,
      city,
      is_supplier,
      is_customer,
      supplier_status,
      customer_status
    } = req.body;

    // Check if partner exists
    const [existing] = await db.query(
      'SELECT id FROM business_partners WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Business partner not found'
      });
    }

    if (!is_supplier && !is_customer) {
      return res.status(400).json({
        success: false,
        message: 'Partner must be either a supplier, customer, or both'
      });
    }

    // Update partner
    await db.query(
      `UPDATE business_partners 
       SET name = ?, contact_person = ?, phone = ?, email = ?, 
           address = ?, city = ?, is_supplier = ?, is_customer = ?,
           supplier_status = ?, customer_status = ?
       WHERE id = ?`,
      [
        name,
        contact_person || null,
        phone || null,
        email || null,
        address || null,
        city || null,
        is_supplier || false,
        is_customer || false,
        is_supplier ? (supplier_status || 'active') : null,
        is_customer ? (customer_status || 'active') : null,
        req.params.id
      ]
    );

    // Get updated partner
    const [updatedPartner] = await db.query(
      'SELECT * FROM business_partners WHERE id = ?',
      [req.params.id]
    );

    res.status(200).json({
      success: true,
      message: 'Business partner updated successfully',
      data: updatedPartner[0]
    });

  } catch (error) {
    console.error('Update partner error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating business partner'
    });
  }
};

// @desc    Delete business partner
// @route   DELETE /api/partners/:id
// @access  Private/Admin
exports.deletePartner = async (req, res) => {
  try {
    // Check if partner exists
    const [existing] = await db.query(
      'SELECT id FROM business_partners WHERE id = ?',
      [req.params.id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Business partner not found'
      });
    }

    // Check if partner is used in transactions
    const [transactions] = await db.query(
      'SELECT COUNT(*) as count FROM material_transactions WHERE partner_id = ?',
      [req.params.id]
    );

    if (transactions[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete partner. It is linked to transactions. Consider marking it as inactive instead.'
      });
    }

    // Delete partner
    await db.query('DELETE FROM business_partners WHERE id = ?', [req.params.id]);

    res.status(200).json({
      success: true,
      message: 'Business partner deleted successfully'
    });

  } catch (error) {
    console.error('Delete partner error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting business partner'
    });
  }
};

// @desc    Get business partner statistics
// @route   GET /api/partners/stats
// @access  Private
exports.getPartnerStats = async (req, res) => {
  try {
    // Total partners
    const [total] = await db.query(
      'SELECT COUNT(*) as count FROM business_partners'
    );

    // Suppliers only
    const [suppliers] = await db.query(
      'SELECT COUNT(*) as count FROM business_partners WHERE is_supplier = TRUE AND is_customer = FALSE'
    );

    // Customers only
    const [customers] = await db.query(
      'SELECT COUNT(*) as count FROM business_partners WHERE is_customer = TRUE AND is_supplier = FALSE'
    );

    // Both supplier and customer
    const [both] = await db.query(
      'SELECT COUNT(*) as count FROM business_partners WHERE is_supplier = TRUE AND is_customer = TRUE'
    );

    // Active suppliers
    const [activeSuppliers] = await db.query(
      'SELECT COUNT(*) as count FROM business_partners WHERE is_supplier = TRUE AND supplier_status = "active"'
    );

    // Active customers
    const [activeCustomers] = await db.query(
      'SELECT COUNT(*) as count FROM business_partners WHERE is_customer = TRUE AND customer_status = "active"'
    );

    res.status(200).json({
      success: true,
      data: {
        total: total[0].count,
        suppliers: suppliers[0].count,
        customers: customers[0].count,
        both: both[0].count,
        activeSuppliers: activeSuppliers[0].count,
        activeCustomers: activeCustomers[0].count
      }
    });

  } catch (error) {
    console.error('Get partner stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching partner statistics'
    });
  }
}; 
 / /   @ d e s c         G e t   p a r t n e r   l e d g e r   e n t r i e s  
 / /   @ r o u t e       G E T   / a p i / p a r t n e r s / : i d / l e d g e r  
 / /   @ a c c e s s     P r i v a t e  
 e x p o r t s . g e t P a r t n e r L e d g e r   =   a s y n c   ( r e q ,   r e s )   = >   {  
         t r y   {  
                 c o n s t   {   s t a r t _ d a t e ,   e n d _ d a t e ,   e n t r y _ t y p e   }   =   r e q . q u e r y ;  
  
                 l e t   q u e r y   =   `  
             S E L E C T    
                 p l e . * ,  
                 u . n a m e   a s   c r e a t e d _ b y _ n a m e  
             F R O M   p a r t n e r _ l e d g e r _ e n t r i e s   p l e  
             L E F T   J O I N   u s e r s   u   O N   p l e . c r e a t e d _ b y   =   u . i d  
             W H E R E   p l e . p a r t n e r _ i d   =   ?  
         ` ;  
  
                 c o n s t   p a r a m s   =   [ r e q . p a r a m s . i d ] ;  
  
                 i f   ( s t a r t _ d a t e )   {  
                         q u e r y   + =   '   A N D   p l e . e n t r y _ d a t e   > =   ? ' ;  
                         p a r a m s . p u s h ( s t a r t _ d a t e ) ;  
                 }  
  
                 i f   ( e n d _ d a t e )   {  
                         q u e r y   + =   '   A N D   p l e . e n t r y _ d a t e   < =   ? ' ;  
                         p a r a m s . p u s h ( e n d _ d a t e ) ;  
                 }  
  
                 i f   ( e n t r y _ t y p e )   {  
                         q u e r y   + =   '   A N D   p l e . e n t r y _ t y p e   =   ? ' ;  
                         p a r a m s . p u s h ( e n t r y _ t y p e ) ;  
                 }  
  
                 q u e r y   + =   '   O R D E R   B Y   p l e . e n t r y _ d a t e   D E S C ,   p l e . c r e a t e d _ a t   D E S C ' ;  
  
                 c o n s t   [ e n t r i e s ]   =   a w a i t   d b . q u e r y ( q u e r y ,   p a r a m s ) ;  
  
                 / /   G e t   p a r t n e r   i n f o  
                 c o n s t   [ p a r t n e r ]   =   a w a i t   d b . q u e r y (  
                         ' S E L E C T   *   F R O M   b u s i n e s s _ p a r t n e r s   W H E R E   i d   =   ? ' ,  
                         [ r e q . p a r a m s . i d ]  
                 ) ;  
  
                 i f   ( p a r t n e r . l e n g t h   = = =   0 )   {  
                         r e t u r n   r e s . s t a t u s ( 4 0 4 ) . j s o n ( {  
                                 s u c c e s s :   f a l s e ,  
                                 m e s s a g e :   ' P a r t n e r   n o t   f o u n d '  
                         } ) ;  
                 }  
  
                 / /   C a l c u l a t e   c u r r e n t   b a l a n c e  
                 c o n s t   [ b a l a n c e R e s u l t ]   =   a w a i t   d b . q u e r y (  
                         ' S E L E C T   b a l a n c e   F R O M   p a r t n e r _ l e d g e r _ e n t r i e s   W H E R E   p a r t n e r _ i d   =   ?   O R D E R   B Y   c r e a t e d _ a t   D E S C   L I M I T   1 ' ,  
                         [ r e q . p a r a m s . i d ]  
                 ) ;  
  
                 c o n s t   c u r r e n t B a l a n c e   =   b a l a n c e R e s u l t . l e n g t h   >   0   ?   b a l a n c e R e s u l t [ 0 ] . b a l a n c e   :   0 ;  
  
                 r e s . s t a t u s ( 2 0 0 ) . j s o n ( {  
                         s u c c e s s :   t r u e ,  
                         d a t a :   {  
                                 p a r t n e r :   p a r t n e r [ 0 ] ,  
                                 e n t r i e s :   e n t r i e s ,  
                                 c u r r e n t B a l a n c e :   c u r r e n t B a l a n c e  
                         }  
                 } ) ;  
  
         }   c a t c h   ( e r r o r )   {  
                 c o n s o l e . e r r o r ( ' G e t   p a r t n e r   l e d g e r   e r r o r : ' ,   e r r o r ) ;  
                 r e s . s t a t u s ( 5 0 0 ) . j s o n ( {  
                         s u c c e s s :   f a l s e ,  
                         m e s s a g e :   ' E r r o r   f e t c h i n g   p a r t n e r   l e d g e r '  
                 } ) ;  
         }  
 } ;  
  
 / /   @ d e s c         R e c o r d   p a y m e n t   t o   s u p p l i e r  
 / /   @ r o u t e       P O S T   / a p i / p a r t n e r s / : i d / p a y m e n t  
 / /   @ a c c e s s     P r i v a t e  
 e x p o r t s . r e c o r d P a y m e n t   =   a s y n c   ( r e q ,   r e s )   = >   {  
         c o n s t   c o n n e c t i o n   =   a w a i t   d b . g e t C o n n e c t i o n ( ) ;  
  
         t r y   {  
                 a w a i t   c o n n e c t i o n . b e g i n T r a n s a c t i o n ( ) ;  
  
                 c o n s t   {   e n t r y _ d a t e ,   a m o u n t ,   n o t e s   }   =   r e q . b o d y ;  
  
                 i f   ( ! e n t r y _ d a t e   | |   ! a m o u n t   | |   a m o u n t   < =   0 )   {  
                         a w a i t   c o n n e c t i o n . r o l l b a c k ( ) ;  
                         r e t u r n   r e s . s t a t u s ( 4 0 0 ) . j s o n ( {  
                                 s u c c e s s :   f a l s e ,  
                                 m e s s a g e :   ' R e q u i r e d   f i e l d s :   e n t r y _ d a t e ,   a m o u n t   ( m u s t   b e   >   0 ) '  
                         } ) ;  
                 }  
  
                 / /   G e t   c u r r e n t   b a l a n c e  
                 c o n s t   [ b a l a n c e R e s u l t ]   =   a w a i t   c o n n e c t i o n . q u e r y (  
                         ' S E L E C T   b a l a n c e   F R O M   p a r t n e r _ l e d g e r _ e n t r i e s   W H E R E   p a r t n e r _ i d   =   ?   O R D E R   B Y   c r e a t e d _ a t   D E S C   L I M I T   1 ' ,  
                         [ r e q . p a r a m s . i d ]  
                 ) ;  
  
                 c o n s t   c u r r e n t B a l a n c e   =   b a l a n c e R e s u l t . l e n g t h   >   0   ?   p a r s e F l o a t ( b a l a n c e R e s u l t [ 0 ] . b a l a n c e )   :   0 ;  
                 c o n s t   n e w B a l a n c e   =   c u r r e n t B a l a n c e   -   p a r s e F l o a t ( a m o u n t ) ;   / /   P a y m e n t   r e d u c e s   b a l a n c e  
  
                 / /   I n s e r t   l e d g e r   e n t r y  
                 c o n s t   [ r e s u l t ]   =   a w a i t   c o n n e c t i o n . q u e r y ( `  
             I N S E R T   I N T O   p a r t n e r _ l e d g e r _ e n t r i e s    
             ( p a r t n e r _ i d ,   e n t r y _ d a t e ,   e n t r y _ t y p e ,   a m o u n t ,   b a l a n c e ,   n o t e s ,   c r e a t e d _ b y )  
             V A L U E S   ( ? ,   ? ,   ' p a y m e n t ' ,   ? ,   ? ,   ? ,   ? )  
         ` ,   [ r e q . p a r a m s . i d ,   e n t r y _ d a t e ,   a m o u n t ,   n e w B a l a n c e ,   n o t e s   | |   n u l l ,   r e q . u s e r . i d ] ) ;  
  
                 a w a i t   c o n n e c t i o n . c o m m i t ( ) ;  
  
                 / /   G e t   t h e   c r e a t e d   e n t r y  
                 c o n s t   [ n e w E n t r y ]   =   a w a i t   c o n n e c t i o n . q u e r y (  
                         ' S E L E C T   *   F R O M   p a r t n e r _ l e d g e r _ e n t r i e s   W H E R E   i d   =   ? ' ,  
                         [ r e s u l t . i n s e r t I d ]  
                 ) ;  
  
                 r e s . s t a t u s ( 2 0 1 ) . j s o n ( {  
                         s u c c e s s :   t r u e ,  
                         m e s s a g e :   ' P a y m e n t   r e c o r d e d   s u c c e s s f u l l y ' ,  
                         d a t a :   n e w E n t r y [ 0 ]  
                 } ) ;  
  
         }   c a t c h   ( e r r o r )   {  
                 a w a i t   c o n n e c t i o n . r o l l b a c k ( ) ;  
                 c o n s o l e . e r r o r ( ' R e c o r d   p a y m e n t   e r r o r : ' ,   e r r o r ) ;  
                 r e s . s t a t u s ( 5 0 0 ) . j s o n ( {  
                         s u c c e s s :   f a l s e ,  
                         m e s s a g e :   ' E r r o r   r e c o r d i n g   p a y m e n t ' ,  
                         e r r o r :   e r r o r . m e s s a g e  
                 } ) ;  
         }   f i n a l l y   {  
                 c o n n e c t i o n . r e l e a s e ( ) ;  
         }  
 } ;  
  
 / /   @ d e s c         R e c o r d   r e c e i p t   f r o m   c u s t o m e r  
 / /   @ r o u t e       P O S T   / a p i / p a r t n e r s / : i d / r e c e i p t  
 / /   @ a c c e s s     P r i v a t e  
 e x p o r t s . r e c o r d R e c e i p t   =   a s y n c   ( r e q ,   r e s )   = >   {  
         c o n s t   c o n n e c t i o n   =   a w a i t   d b . g e t C o n n e c t i o n ( ) ;  
  
         t r y   {  
                 a w a i t   c o n n e c t i o n . b e g i n T r a n s a c t i o n ( ) ;  
  
                 c o n s t   {   e n t r y _ d a t e ,   a m o u n t ,   n o t e s   }   =   r e q . b o d y ;  
  
                 i f   ( ! e n t r y _ d a t e   | |   ! a m o u n t   | |   a m o u n t   < =   0 )   {  
                         a w a i t   c o n n e c t i o n . r o l l b a c k ( ) ;  
                         r e t u r n   r e s . s t a t u s ( 4 0 0 ) . j s o n ( {  
                                 s u c c e s s :   f a l s e ,  
                                 m e s s a g e :   ' R e q u i r e d   f i e l d s :   e n t r y _ d a t e ,   a m o u n t   ( m u s t   b e   >   0 ) '  
                         } ) ;  
                 }  
  
                 / /   G e t   c u r r e n t   b a l a n c e  
                 c o n s t   [ b a l a n c e R e s u l t ]   =   a w a i t   c o n n e c t i o n . q u e r y (  
                         ' S E L E C T   b a l a n c e   F R O M   p a r t n e r _ l e d g e r _ e n t r i e s   W H E R E   p a r t n e r _ i d   =   ?   O R D E R   B Y   c r e a t e d _ a t   D E S C   L I M I T   1 ' ,  
                         [ r e q . p a r a m s . i d ]  
                 ) ;  
  
                 c o n s t   c u r r e n t B a l a n c e   =   b a l a n c e R e s u l t . l e n g t h   >   0   ?   p a r s e F l o a t ( b a l a n c e R e s u l t [ 0 ] . b a l a n c e )   :   0 ;  
                 c o n s t   n e w B a l a n c e   =   c u r r e n t B a l a n c e   -   p a r s e F l o a t ( a m o u n t ) ;   / /   R e c e i p t   r e d u c e s   r e c e i v a b l e  
  
                 / /   I n s e r t   l e d g e r   e n t r y  
                 c o n s t   [ r e s u l t ]   =   a w a i t   c o n n e c t i o n . q u e r y ( `  
             I N S E R T   I N T O   p a r t n e r _ l e d g e r _ e n t r i e s    
             ( p a r t n e r _ i d ,   e n t r y _ d a t e ,   e n t r y _ t y p e ,   a m o u n t ,   b a l a n c e ,   n o t e s ,   c r e a t e d _ b y )  
             V A L U E S   ( ? ,   ? ,   ' r e c e i p t ' ,   ? ,   ? ,   ? ,   ? )  
         ` ,   [ r e q . p a r a m s . i d ,   e n t r y _ d a t e ,   a m o u n t ,   n e w B a l a n c e ,   n o t e s   | |   n u l l ,   r e q . u s e r . i d ] ) ;  
  
                 a w a i t   c o n n e c t i o n . c o m m i t ( ) ;  
  
                 / /   G e t   t h e   c r e a t e d   e n t r y  
                 c o n s t   [ n e w E n t r y ]   =   a w a i t   c o n n e c t i o n . q u e r y (  
                         ' S E L E C T   *   F R O M   p a r t n e r _ l e d g e r _ e n t r i e s   W H E R E   i d   =   ? ' ,  
                         [ r e s u l t . i n s e r t I d ]  
                 ) ;  
  
                 r e s . s t a t u s ( 2 0 1 ) . j s o n ( {  
                         s u c c e s s :   t r u e ,  
                         m e s s a g e :   ' R e c e i p t   r e c o r d e d   s u c c e s s f u l l y ' ,  
                         d a t a :   n e w E n t r y [ 0 ]  
                 } ) ;  
  
         }   c a t c h   ( e r r o r )   {  
                 a w a i t   c o n n e c t i o n . r o l l b a c k ( ) ;  
                 c o n s o l e . e r r o r ( ' R e c o r d   r e c e i p t   e r r o r : ' ,   e r r o r ) ;  
                 r e s . s t a t u s ( 5 0 0 ) . j s o n ( {  
                         s u c c e s s :   f a l s e ,  
                         m e s s a g e :   ' E r r o r   r e c o r d i n g   r e c e i p t ' ,  
                         e r r o r :   e r r o r . m e s s a g e  
                 } ) ;  
         }   f i n a l l y   {  
                 c o n n e c t i o n . r e l e a s e ( ) ;  
         }  
 } ;  
  
 / /   @ d e s c         R e c o r d   c r e d i t / d e b i t   n o t e  
 / /   @ r o u t e       P O S T   / a p i / p a r t n e r s / : i d / c r e d i t - n o t e  
 / /   @ a c c e s s     P r i v a t e  
 e x p o r t s . r e c o r d C r e d i t N o t e   =   a s y n c   ( r e q ,   r e s )   = >   {  
         c o n s t   c o n n e c t i o n   =   a w a i t   d b . g e t C o n n e c t i o n ( ) ;  
  
         t r y   {  
                 a w a i t   c o n n e c t i o n . b e g i n T r a n s a c t i o n ( ) ;  
  
                 c o n s t   {   e n t r y _ d a t e ,   a m o u n t ,   e n t r y _ t y p e ,   n o t e s   }   =   r e q . b o d y ;  
  
                 i f   ( ! e n t r y _ d a t e   | |   ! a m o u n t   | |   a m o u n t   < =   0   | |   ! e n t r y _ t y p e )   {  
                         a w a i t   c o n n e c t i o n . r o l l b a c k ( ) ;  
                         r e t u r n   r e s . s t a t u s ( 4 0 0 ) . j s o n ( {  
                                 s u c c e s s :   f a l s e ,  
                                 m e s s a g e :   ' R e q u i r e d   f i e l d s :   e n t r y _ d a t e ,   a m o u n t ,   e n t r y _ t y p e   ( c r e d i t _ n o t e / d e b i t _ n o t e ) '  
                         } ) ;  
                 }  
  
                 / /   G e t   c u r r e n t   b a l a n c e  
                 c o n s t   [ b a l a n c e R e s u l t ]   =   a w a i t   c o n n e c t i o n . q u e r y (  
                         ' S E L E C T   b a l a n c e   F R O M   p a r t n e r _ l e d g e r _ e n t r i e s   W H E R E   p a r t n e r _ i d   =   ?   O R D E R   B Y   c r e a t e d _ a t   D E S C   L I M I T   1 ' ,  
                         [ r e q . p a r a m s . i d ]  
                 ) ;  
  
                 c o n s t   c u r r e n t B a l a n c e   =   b a l a n c e R e s u l t . l e n g t h   >   0   ?   p a r s e F l o a t ( b a l a n c e R e s u l t [ 0 ] . b a l a n c e )   :   0 ;  
  
                 / /   C r e d i t   n o t e   r e d u c e s   b a l a n c e ,   d e b i t   n o t e   i n c r e a s e s   b a l a n c e  
                 c o n s t   n e w B a l a n c e   =   e n t r y _ t y p e   = = =   ' c r e d i t _ n o t e '  
                         ?   c u r r e n t B a l a n c e   -   p a r s e F l o a t ( a m o u n t )  
                         :   c u r r e n t B a l a n c e   +   p a r s e F l o a t ( a m o u n t ) ;  
  
                 / /   I n s e r t   l e d g e r   e n t r y  
                 c o n s t   [ r e s u l t ]   =   a w a i t   c o n n e c t i o n . q u e r y ( `  
             I N S E R T   I N T O   p a r t n e r _ l e d g e r _ e n t r i e s    
             ( p a r t n e r _ i d ,   e n t r y _ d a t e ,   e n t r y _ t y p e ,   a m o u n t ,   b a l a n c e ,   n o t e s ,   c r e a t e d _ b y )  
             V A L U E S   ( ? ,   ? ,   ? ,   ? ,   ? ,   ? ,   ? )  
         ` ,   [ r e q . p a r a m s . i d ,   e n t r y _ d a t e ,   e n t r y _ t y p e ,   a m o u n t ,   n e w B a l a n c e ,   n o t e s   | |   n u l l ,   r e q . u s e r . i d ] ) ;  
  
                 a w a i t   c o n n e c t i o n . c o m m i t ( ) ;  
  
                 / /   G e t   t h e   c r e a t e d   e n t r y  
                 c o n s t   [ n e w E n t r y ]   =   a w a i t   c o n n e c t i o n . q u e r y (  
                         ' S E L E C T   *   F R O M   p a r t n e r _ l e d g e r _ e n t r i e s   W H E R E   i d   =   ? ' ,  
                         [ r e s u l t . i n s e r t I d ]  
                 ) ;  
  
                 r e s . s t a t u s ( 2 0 1 ) . j s o n ( {  
                         s u c c e s s :   t r u e ,  
                         m e s s a g e :   ` $ { e n t r y _ t y p e   = = =   ' c r e d i t _ n o t e '   ?   ' C r e d i t '   :   ' D e b i t ' }   n o t e   r e c o r d e d   s u c c e s s f u l l y ` ,  
                         d a t a :   n e w E n t r y [ 0 ]  
                 } ) ;  
  
         }   c a t c h   ( e r r o r )   {  
                 a w a i t   c o n n e c t i o n . r o l l b a c k ( ) ;  
                 c o n s o l e . e r r o r ( ' R e c o r d   c r e d i t / d e b i t   n o t e   e r r o r : ' ,   e r r o r ) ;  
                 r e s . s t a t u s ( 5 0 0 ) . j s o n ( {  
                         s u c c e s s :   f a l s e ,  
                         m e s s a g e :   ' E r r o r   r e c o r d i n g   n o t e ' ,  
                         e r r o r :   e r r o r . m e s s a g e  
                 } ) ;  
         }   f i n a l l y   {  
                 c o n n e c t i o n . r e l e a s e ( ) ;  
         }  
 } ;  
  
 / /   H e l p e r   f u n c t i o n   t o   c r e a t e   l e d g e r   e n t r y   ( u s e d   b y   o t h e r   c o n t r o l l e r s )  
 e x p o r t s . c r e a t e L e d g e r E n t r y   =   a s y n c   ( c o n n e c t i o n ,   p a r t n e r I d ,   e n t r y D a t e ,   e n t r y T y p e ,   a m o u n t ,   r e f e r e n c e T y p e ,   r e f e r e n c e I d ,   n o t e s ,   u s e r I d )   = >   {  
         t r y   {  
                 / /   G e t   c u r r e n t   b a l a n c e  
                 c o n s t   [ b a l a n c e R e s u l t ]   =   a w a i t   c o n n e c t i o n . q u e r y (  
                         ' S E L E C T   b a l a n c e   F R O M   p a r t n e r _ l e d g e r _ e n t r i e s   W H E R E   p a r t n e r _ i d   =   ?   O R D E R   B Y   c r e a t e d _ a t   D E S C   L I M I T   1 ' ,  
                         [ p a r t n e r I d ]  
                 ) ;  
  
                 c o n s t   c u r r e n t B a l a n c e   =   b a l a n c e R e s u l t . l e n g t h   >   0   ?   p a r s e F l o a t ( b a l a n c e R e s u l t [ 0 ] . b a l a n c e )   :   0 ;  
  
                 / /   C a l c u l a t e   n e w   b a l a n c e  
                 / /   P u r c h a s e s   a n d   s a l e s   i n c r e a s e   b a l a n c e   ( a m o u n t s   o w e d / r e c e i v a b l e )  
                 / /   P a y m e n t s   a n d   r e c e i p t s   d e c r e a s e   b a l a n c e  
                 l e t   n e w B a l a n c e   =   c u r r e n t B a l a n c e ;  
                 i f   ( e n t r y T y p e   = = =   ' p u r c h a s e '   | |   e n t r y T y p e   = = =   ' s a l e ' )   {  
                         n e w B a l a n c e   =   c u r r e n t B a l a n c e   +   p a r s e F l o a t ( a m o u n t ) ;  
                 }   e l s e   i f   ( e n t r y T y p e   = = =   ' p a y m e n t '   | |   e n t r y T y p e   = = =   ' r e c e i p t ' )   {  
                         n e w B a l a n c e   =   c u r r e n t B a l a n c e   -   p a r s e F l o a t ( a m o u n t ) ;  
                 }  
  
                 / /   I n s e r t   l e d g e r   e n t r y  
                 a w a i t   c o n n e c t i o n . q u e r y ( `  
             I N S E R T   I N T O   p a r t n e r _ l e d g e r _ e n t r i e s    
             ( p a r t n e r _ i d ,   e n t r y _ d a t e ,   e n t r y _ t y p e ,   a m o u n t ,   r e f e r e n c e _ t y p e ,   r e f e r e n c e _ i d ,   b a l a n c e ,   n o t e s ,   c r e a t e d _ b y )  
             V A L U E S   ( ? ,   ? ,   ? ,   ? ,   ? ,   ? ,   ? ,   ? ,   ? )  
         ` ,   [ p a r t n e r I d ,   e n t r y D a t e ,   e n t r y T y p e ,   a m o u n t ,   r e f e r e n c e T y p e ,   r e f e r e n c e I d ,   n e w B a l a n c e ,   n o t e s ,   u s e r I d ] ) ;  
  
                 r e t u r n   t r u e ;  
         }   c a t c h   ( e r r o r )   {  
                 c o n s o l e . e r r o r ( ' C r e a t e   l e d g e r   e n t r y   e r r o r : ' ,   e r r o r ) ;  
                 t h r o w   e r r o r ;  
         }  
 } ;  
 