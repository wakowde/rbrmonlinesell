<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Configuration
$config = [
    'recipient_email' => 'rbrmitsolutionsest2025@gmail.com',
    'site_name' => 'RBRM IT Solutions',
    'from_email' => 'noreply@rbrmitsolutions.com',
    'orders_file' => 'orders.json', // File to store orders
];

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

// Get JSON input
$jsonInput = file_get_contents('php://input');
$orderData = json_decode($jsonInput, true);

// Validate input
if (!$orderData) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid JSON data']);
    exit;
}

// Validate required fields
$requiredFields = ['items', 'subtotal', 'shipping', 'total', 'timestamp'];
foreach ($requiredFields as $field) {
    if (!isset($orderData[$field])) {
        http_response_code(400);
        echo json_encode(['error' => "Missing required field: {$field}"]);
        exit;
    }
}

// Validate items array
if (!is_array($orderData['items']) || empty($orderData['items'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Order must contain at least one item']);
    exit;
}

// Generate unique order ID
$orderID = 'RBRM-' . date('Ymd') . '-' . strtoupper(substr(uniqid(), -6));

// Prepare order data
$order = [
    'order_id' => $orderID,
    'timestamp' => $orderData['timestamp'],
    'created_at' => date('Y-m-d H:i:s'),
    'ip_address' => $_SERVER['REMOTE_ADDR'] ?? 'Unknown',
    'user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? 'Unknown',
    'items' => $orderData['items'],
    'subtotal' => floatval($orderData['subtotal']),
    'shipping' => floatval($orderData['shipping']),
    'total' => floatval($orderData['total']),
    'status' => 'pending',
    'customer_info' => null // To be added later with customer details
];

try {
    // Save order to file
    $ordersSaved = saveOrderToFile($order, $config['orders_file']);
    
    if ($ordersSaved) {
        // Send order confirmation email
        $emailSent = sendOrderEmail($order, $config);
        
        // Log order
        error_log("RBRM Order created: {$orderID} - Total: ₱" . number_format($order['total'], 2));
        
        // Return success response
        echo json_encode([
            'success' => true,
            'order_id' => $orderID,
            'message' => 'Order saved successfully',
            'email_sent' => $emailSent
        ]);
    } else {
        throw new Exception('Failed to save order');
    }
    
} catch (Exception $e) {
    error_log("RBRM Order error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'error' => 'Failed to process order: ' . $e->getMessage()
    ]);
}

// Function to save order to JSON file
function saveOrderToFile($order, $filename) {
    try {
        // Load existing orders
        $orders = [];
        if (file_exists($filename)) {
            $existingData = file_get_contents($filename);
            $orders = json_decode($existingData, true) ?: [];
        }
        
        // Add new order
        $orders[] = $order;
        
        // Save back to file
        $jsonData = json_encode($orders, JSON_PRETTY_PRINT);
        return file_put_contents($filename, $jsonData) !== false;
        
    } catch (Exception $e) {
        error_log("Error saving order to file: " . $e->getMessage());
        return false;
    }
}

// Function to send order confirmation email
function sendOrderEmail($order, $config) {
    try {
        $subject = "New Order #{$order['order_id']} - {$config['site_name']}";
        $emailBody = createOrderEmailBody($order, $config);
        
        $headers = [
            'From' => $config['from_email'],
            'Content-Type' => 'text/html; charset=UTF-8',
            'MIME-Version' => '1.0',
            'X-Mailer' => 'PHP/' . phpversion(),
            'X-Priority' => '2', // High priority for orders
        ];
        
        $headerString = '';
        foreach ($headers as $key => $value) {
            $headerString .= $key . ': ' . $value . "\r\n";
        }
        
        return mail($config['recipient_email'], $subject, $emailBody, $headerString);
        
    } catch (Exception $e) {
        error_log("Error sending order email: " . $e->getMessage());
        return false;
    }
}

// Function to create order email body
function createOrderEmailBody($order, $config) {
    $itemsHtml = '';
    foreach ($order['items'] as $item) {
        $itemTotal = $item['price'] * $item['quantity'];
        $itemsHtml .= "
            <tr>
                <td style='padding: 12px; border-bottom: 1px solid #eee;'>{$item['name']}</td>
                <td style='padding: 12px; border-bottom: 1px solid #eee; text-align: center;'>{$item['quantity']}</td>
                <td style='padding: 12px; border-bottom: 1px solid #eee; text-align: right;'>₱" . number_format($item['price'], 2) . "</td>
                <td style='padding: 12px; border-bottom: 1px solid #eee; text-align: right; font-weight: 600;'>₱" . number_format($itemTotal, 2) . "</td>
            </tr>
        ";
    }
    
    $timestamp = date('F j, Y g:i A', strtotime($order['created_at']));
    
    return "
    <html>
    <head>
        <title>New Order - {$order['order_id']}</title>
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 700px; margin: 0 auto; background: #ffffff; }
            .header { background: linear-gradient(135deg, #0f1724, #1e3a5f); color: #fff; padding: 30px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; }
            .order-info { background: #f8f9fa; padding: 25px; margin: 20px 0; border-left: 4px solid #7cc7ff; }
            .content { padding: 30px; }
            .order-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            .order-table th { background: #f8f9fa; padding: 15px 12px; text-align: left; font-weight: 600; border-bottom: 2px solid #dee2e6; }
            .order-table td { padding: 12px; border-bottom: 1px solid #eee; }
            .totals { background: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 8px; }
            .total-row { display: flex; justify-content: space-between; padding: 8px 0; }
            .total-row.final { font-weight: 700; font-size: 18px; border-top: 2px solid #dee2e6; padding-top: 15px; margin-top: 15px; }
            .footer { background: #e9ecef; padding: 20px; text-align: center; font-size: 12px; color: #666; }
            .status-badge { display: inline-block; background: #ffd166; color: #1a1a1a; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; text-transform: uppercase; }
        </style>
    </head>
    <body>
        <div class='container'>
            <div class='header'>
                <h1>🛒 New Order Received</h1>
                <p>Order #{$order['order_id']}</p>
            </div>
            <div class='content'>
                <div class='order-info'>
                    <h3>Order Information</h3>
                    <p><strong>Order ID:</strong> {$order['order_id']}</p>
                    <p><strong>Date:</strong> {$timestamp}</p>
                    <p><strong>Status:</strong> <span class='status-badge'>{$order['status']}</span></p>
                    <p><strong>IP Address:</strong> {$order['ip_address']}</p>
                </div>
                
                <h3>Order Items</h3>
                <table class='order-table'>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th style='text-align: center;'>Quantity</th>
                            <th style='text-align: right;'>Unit Price</th>
                            <th style='text-align: right;'>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {$itemsHtml}
                    </tbody>
                </table>
                
                <div class='totals'>
                    <div class='total-row'>
                        <span>Subtotal:</span>
                        <span>₱" . number_format($order['subtotal'], 2) . "</span>
                    </div>
                    <div class='total-row'>
                        <span>Shipping:</span>
                        <span>" . ($order['shipping'] > 0 ? '₱' . number_format($order['shipping'], 2) : 'FREE') . "</span>
                    </div>
                    <div class='total-row final'>
                        <span>Total:</span>
                        <span>₱" . number_format($order['total'], 2) . "</span>
                    </div>
                </div>
                
                <div style='background: #e8f4fd; padding: 20px; border-radius: 8px; margin-top: 30px;'>
                    <h4 style='color: #0f1724; margin: 0 0 10px;'>Next Steps:</h4>
                    <ul style='margin: 0; padding-left: 20px; color: #555;'>
                        <li>Review the order details above</li>
                        <li>Contact the customer to confirm payment and delivery details</li>
                        <li>Update the order status once payment is received</li>
                        <li>Prepare items for shipping/pickup</li>
                    </ul>
                </div>
            </div>
            <div class='footer'>
                <p>This order was placed through the {$config['site_name']} website.</p>
                <p>For questions about this order, please contact the customer or update the order status in your system.</p>
            </div>
        </div>
    </body>
    </html>
    ";
}