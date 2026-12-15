<?php
if (PHP_SAPI !== 'cli') exit;
if (PHP_VERSION_ID < 80000 || !extension_loaded('mysqli')) { echo "Gunakan PHP 8+ dengan mysqli.\n"; exit(1); }
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
try {
    $db = new mysqli('127.0.0.1',getenv('DB_USER'),getenv('DB_PASS') ?: '');
    $db->set_charset('utf8mb4');
    $exists = $db->query("SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name='mapindo_demo'")->fetch_row()[0];
    if (!$exists) {
        echo "Membuat database lokal mapindo_demo.\n";
        $db->query('CREATE DATABASE mapindo_demo CHARACTER SET utf8mb4');
        $db->select_db('mapindo_demo');
        $db->multi_query(file_get_contents(__DIR__.'/../backend/database/mapindo-full.sql'));
        while ($db->more_results()) $db->next_result();
        $stmt = $db->prepare("INSERT INTO users (id,name,email,phone,password,role,saved_payment_methods) VALUES (?,?,?,?,?,?,'[]')");
        $accounts = [
            ['user-admin-1','Demo Admin','admin@example.test','080000000001','admin'],
            ['user-cust-1','Demo Customer','customer@example.test','080000000002','customer']
        ];
        $db->begin_transaction();
        foreach ($accounts as [$id,$name,$email,$phone,$role]) {
            $pw=bin2hex(random_bytes(8));
            $hash=password_hash($pw,PASSWORD_BCRYPT);
            $stmt->bind_param('ssssss',$id,$name,$email,$phone,$hash,$role);
            $stmt->execute();
            echo "$email   $pw\n";
        }
        $db->query('CREATE TABLE mapindo_local_marker (version_id INT PRIMARY KEY)');
        $db->query('INSERT INTO mapindo_local_marker VALUES (1)');
        $db->commit();
        echo "Simpan password demo di atas. Password hanya ditampilkan sekali.\n";
    } else {
        $db->select_db('mapindo_demo');
        if (!$db->query('SELECT version_id FROM mapindo_local_marker WHERE version_id=1')->num_rows) throw new Exception();
    }
    echo "Buka http://127.0.0.1:8080/login setelah server aktif.\n";
    exit(0);
} catch(Throwable $e) {
    fwrite(STDERR,"Setup berhenti. Cek MySQL XAMPP, konfigurasi lokal, dan nama database mapindo_demo. Tidak ada tabel yang dihapus. Kode: ".$e->getCode()."\n");
    exit(1);
}
