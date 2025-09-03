<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Configuration - UPDATE THESE WITH YOUR ACTUAL DETAILS
$config = [
    'recipient_email' => 'rbrmitsolutionsest2025@gmail.com', // Your actual email
    'site_name' => 'RBRM IT Solutions',
    'from_email' => 'noreply@rbrmitsolutions.com', // Update with your domain
    'smtp_host' => 'smtp.gmail.com', // Your SMTP server if using PHPMailer
    'smtp_port' => 587,
    'smtp_username' => 'your-email@gmail.com', // Your email for SMTP
    'smtp_password' => 'your-app-password', // Your app password for SMTP
];

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

// Get input data
$name = trim($_POST['name'] ?? '');
$email = trim($_POST['email'] ?? '');
$message = trim($_POST['message'] ?? '');

// Validation
$errors = [];

if (empty($name)) {
    $errors[] = 'Name is required';
} elseif (strlen($name) < 2) {
    $errors[] = 'Name must be at least 2 characters long';
}

if (empty($email)) {
    $errors[] = 'Email is required';
} elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors[] = 'Invalid email format';
}

if (empty($message)) {
    $errors[] = 'Message is required';
} elseif (strlen($message) < 10) {
    $errors[] = 'Message must be at least 10 characters long';
}

// Spam protection - honeypot
if (!empty($_POST['_gotcha'])) {
    // Honeypot field was filled - likely spam
    http_response_code(200);
    echo json_encode(['success' => true]);
    exit;
}

// Basic rate limiting
session_start();
$rate_limit_key = 'last_contact_' . $_SERVER['REMOTE_ADDR'];
$last_contact = $_SESSION[$rate_limit_key] ?? 0;
$rate_limit_seconds = 60; // 1 minute between submissions

if (time() - $last_contact < $rate_limit_seconds) {
    http_response_code(429);
    echo json_encode(['error' => 'Please wait ' . ($rate_limit_seconds - (time() - $last_contact)) . ' seconds before sending another message']);
    exit;
}

if (!empty($errors)) {
    http_response_code(400);
    echo json_encode(['error' => implode(', ', $errors)]);
    exit;
}

// Sanitize input
$name = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
$email = filter_var($email, FILTER_SANITIZE_EMAIL);
$message = htmlspecialchars($message, ENT_QUOTES, 'UTF-8');

// Create email content
$subject = "New Contact Form - {$config['site_name']}";
$email_body = createEmailBody($name, $email, $message, $config['site_name']);

// Email headers
$headers = [
    'From' => $config['from_email'],
    'Reply-To' => $email,
    'Content-Type' => 'text/html; charset=UTF-8',
    'MIME-Version' => '1.0',
    'X-Mailer' => 'PHP/' . phpversion(),
    'X-Priority' => '3',
];

$header_string = '';
foreach ($headers as $key => $value) {
    $header_string .= $key . ': ' . $value . "\r\n";
}

// Try to send email
try {
    if (mail($config['recipient_email'], $subject, $email_body, $header_string)) {
        // Update rate limiting
        $_SESSION[$rate_limit_key] = time();
        
        // Log successful submission
        error_log("RBRM Contact form: {$name} <{$email}> - " . date('Y-m-d H:i:s'));
        
        // Send auto-reply to customer
        sendAutoReply($email, $name, $config);
        
        echo json_encode([
            'success' => true,
            'message' => 'Thank you! Your message has been sent successfully. We\'ll get back to you within 24 hours.'
        ]);
    } else {
        throw new Exception('Mail function failed');
    }
    
} catch (Exception $e) {
    error_log("RBRM Contact form error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'error' => 'Failed to send email. Please try again or contact us directly at ' . $config['recipient_email']
    ]);
}

function createEmailBody($name, $email, $message, $siteName) {
    $timestamp = date('Y-m-d H:i:s');
    $ip = $_SERVER['REMOTE_ADDR'];
    $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? 'Unknown';
    
    return "
    <html>
    <head>
        <title>New Contact Form Submission</title>
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
            .header { background: linear-gradient(135deg, #0f1724, #1e3a5f); color: #fff; padding: 30px; text-align: center; }
            .header h1 { margin: 0; font-size: 24px; }
            .content { padding: 30px; background: #f8f9fa; }
            .field { margin-bottom: 20px; padding: 15px; background: white; border-radius: 8px; border-left: 4px solid #7cc7ff; }
            .field-label { font-weight: bold; color: #0f1724; margin-bottom: 8px; display: block; }
            .field-value { color: #555; line-height: 1.5; }
            .message-field { background: #fff; border: 1px solid #ddd; padding: 20px; border-radius: 8px; font-family: inherit; }
            .footer { background: #e9ecef; padding: 20px; text-align: center; font-size: 12px; color: #666; }
            .meta-info { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 11px; color: #888; }
        </style>
    </head>
    <body>
        <div class='container'>
            <div class='header'>
                <h1>🔔 New Contact Message</h1>
                <p>From {$siteName} Website</p>
            </div>
            <div class='content'>
                <div class='field'>
                    <span class='field-label'>👤 Name:</span>
                    <div class='field-value'>{$name}</div>
                </div>
                <div class='field'>
                    <span class='field-label'>📧 Email:</span>
                    <div class='field-value'>{$email}</div>
                </div>
                <div class='field'>
                    <span class='field-label'>💬 Message:</span>
                    <div class='message-field'>" . nl2br($message) . "</div>
                </div>
                
                <div class='meta-info'>
                    <strong>📊 Submission Details:</strong><br>
                    <strong>Submitted:</strong> {$timestamp}<br>
                    <strong>IP Address:</strong> {$ip}<br>
                    <strong>User Agent:</strong> {$userAgent}
                </div>
            </div>
            <div class='footer'>
                <p>This email was sent from your {$siteName} website contact form.</p>
                <p>Please reply directly to this email to respond to the customer.</p>
            </div>
        </div>
    </body>
    </html>
    ";
}

function sendAutoReply($customerEmail, $customerName, $config) {
    $subject = "Thank you for contacting {$config['site_name']}";
    
    $autoReplyBody = "
    <html>
    <head>
        <title>Thank You - {$config['site_name']}</title>
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
            .header { background: linear-gradient(135deg, #0f1724, #1e3a5f); color: #fff; padding: 30px; text-align: center; }
            .content { padding: 30px; }
            .footer { background: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #666; border-top: 1px solid #eee; }
            .highlight { color: #7cc7ff; font-weight: bold; }
            .contact-info { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
        </style>
    </head>
    <body>
        <div class='container'>
            <div class='header'>
                <h1>✅ Message Received!</h1>
                <p>Thank you for contacting {$config['site_name']}</p>
            </div>
            <div class='content'>
                <p>Hi <strong>{$customerName}</strong>,</p>
                
                <p>Thank you for your interest in our IT solutions! We've received your message and our team will review it shortly.</p>
                
                <p><span class='highlight'>What happens next?</span></p>
                <ul>
                    <li>Our team will review your inquiry within 24 hours</li>
                    <li>We'll respond with detailed information about our products and services</li>
                    <li>If needed, we'll schedule a consultation to better understand your needs</li>
                </ul>
                
                <div class='contact-info'>
                    <h3>📞 Need immediate assistance?</h3>
                    <p><strong>Phone:</strong> +63 992 824 4212<br>
                    <strong>Email:</strong> rbrmitsolutionsest2025@gmail.com<br>
                    <strong>Business Hours:</strong> Monday - Friday: 9:00 AM - 6:00 PM</p>
                </div>
                
                <p>We're excited to help you with your IT infrastructure needs!</p>
                
                <p>Best regards,<br>
                <strong>The RBRM IT Solutions Team</strong></p>
            </div>
            <div class='footer'>
                <p>This is an automated response. Please do not reply to this email.</p>
                <p>{$config['site_name']} - Building trust through reliable IT solutions</p>
            </div>
        </div>
    </body>
    </html>
    ";
    
    $autoReplyHeaders = [
        'From' => $config['from_email'],
        'Content-Type' => 'text/html; charset=UTF-8',
        'MIME-Version' => '1.0',
        'X-Mailer' => 'PHP/' . phpversion(),
    ];
    
    $headerString = '';
    foreach ($autoReplyHeaders as $key => $value) {
        $headerString .= $key . ': ' . $value . "\r\n";
    }
    
    // Send auto-reply (don't worry if this fails, main email is more important)
    @mail($customerEmail, $subject, $autoReplyBody, $headerString);
}

// Enhanced version with PHPMailer (uncomment if you install PHPMailer)
/*
require_once 'vendor/autoload.php'; // If using Composer
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

function sendEmailWithPHPMailer($config, $name, $email, $message) {
    $mail = new PHPMailer(true);
    
    try {
        // Server settings
        $mail->isSMTP();
        $mail->Host = $config['smtp_host'];
        $mail->SMTPAuth = true;
        $mail->Username = $config['smtp_username'];
        $mail->Password = $config['smtp_password'];
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port = $config['smtp_port'];
        
        // Recipients
        $mail->setFrom($config['smtp_username'], $config['site_name']);
        $mail->addAddress($config['recipient_email']);
        $mail->addReplyTo($email, $name);
        
        // Content
        $mail->isHTML(true);
        $mail->Subject = "New Contact Form - {$config['site_name']}";
        $mail->Body = createEmailBody($name, $email, $message, $config['site_name']);
        
        $mail->send();
        return true;
    } catch (Exception $e) {
        error_log("PHPMailer Error: " . $mail->ErrorInfo);
        return false;
    }
}
*/
?>