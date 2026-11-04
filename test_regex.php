<?php
$base = "D:\\POS\\resources\\app.asar\\build";
$installDir = $base;
if (preg_match('/(.*?)[\/\\\\]resources/', $base, $matches)) {
    $installDir = $matches[1];
}
echo "installDir: " . $installDir . "\n";
